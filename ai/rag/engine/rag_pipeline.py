
import os
import inspect
import time

from pathlib import Path
from typing import Any, Optional

from dotenv import load_dotenv
from google import genai

from rag.engine.retriever import AgrilinkRetriever
from rag.engine.prompt_builder import build_prompt

from agents.farm_context import FarmContext


# ============================================================
# CONFIGURATION DU PROJET
# ============================================================

PROJECT_ROOT = Path(__file__).resolve().parents[2]

load_dotenv(PROJECT_ROOT / ".env", override=True)


# ============================================================
# EXCEPTIONS PERSONNALISÉES
# ============================================================

class AgrilinkPipelineError(Exception):
    """Erreur générale du pipeline AgriLink."""


class AgrilinkConfigurationError(AgrilinkPipelineError):
    """Erreur de configuration."""


class AgrilinkRetrievalError(AgrilinkPipelineError):
    """Erreur pendant la recherche documentaire."""


class AgrilinkGenerationError(AgrilinkPipelineError):
    """Erreur pendant la génération Gemini."""


# ============================================================
# CLASSE PRINCIPALE
# ============================================================

class AgrilinkRAGPipeline:

    def __init__(
        self,
        retriever=None,
        model: Optional[str] = None,
        top_k: int = 5,
        temperature: float = 0.3,
        max_tokens: int = 1500,
        client=None
    ):

        print("=" * 65)
        print("AGRILINK - RAG PIPELINE")
        print("=" * 65)

        self.model = model or os.getenv(
            "GEMINI_MODEL",
            "gemini-3.6-flash"
        )

        self.top_k = top_k
        self.temperature = temperature
        self.max_tokens = max_tokens

        print(f"Modèle Gemini : {self.model}")
        print(f"Nombre de passages : {self.top_k}")
        print(f"Température configurée : {self.temperature}")
        print(f"Maximum de tokens par défaut : {self.max_tokens}")

        # ----------------------------------------------------
        # INITIALISATION DU CLIENT GEMINI
        # ----------------------------------------------------

        if client is not None:

            self.client = client
            print("Client Gemini injecté.")

        else:

            api_key = os.getenv("GEMINI_API_KEY")

            if not api_key:
                raise AgrilinkConfigurationError(
                    "GEMINI_API_KEY est absente du fichier .env."
                )

            try:

                self.client = genai.Client(api_key=api_key)
                print("Client Gemini initialisé.")

            except Exception as error:

                raise AgrilinkConfigurationError(
                    f"Impossible d'initialiser Gemini : {error}"
                ) from error

        # ----------------------------------------------------
        # INITIALISATION DU RETRIEVER
        # ----------------------------------------------------

        if retriever is not None:

            self.retriever = retriever
            print("Retriever injecté.")

        else:

            try:

                self.retriever = AgrilinkRetriever()
                print("Retriever initialisé.")

            except Exception as error:

                raise AgrilinkConfigurationError(
                    f"Impossible d'initialiser le Retriever : {error}"
                ) from error

        print("=" * 65)

    # ========================================================
    # 1. RECHERCHE DOCUMENTAIRE
    # ========================================================

    def _retrieve(
        self,
        question: str,
        category: Optional[str] = None,
        language: Optional[str] = None
    ) -> list:

        try:

            search_method = self.retriever.search

            signature = inspect.signature(search_method)
            parameters = signature.parameters

            accepts_kwargs = any(
                parameter.kind == inspect.Parameter.VAR_KEYWORD
                for parameter in parameters.values()
            )

            kwargs = {}

            for candidate in ("top_k", "n_results", "k"):

                if candidate in parameters or accepts_kwargs:

                    kwargs[candidate] = self.top_k
                    break

            if category:

                if "category" in parameters or accepts_kwargs:
                    kwargs["category"] = category

            if language:

                if "language" in parameters or accepts_kwargs:
                    kwargs["language"] = language

            results = search_method(question, **kwargs)

            if results is None:
                return []

            if isinstance(results, dict):

                results = results.get(
                    "results",
                    results.get("documents", [])
                )

            if not isinstance(results, list):

                raise ValueError(
                    "Le Retriever doit retourner une liste de passages."
                )

            print(f"Passages récupérés : {len(results)}")

            return results

        except Exception as error:

            raise AgrilinkRetrievalError(
                f"Erreur pendant la recherche documentaire : {error}"
            ) from error

    # ========================================================
    # 2. CONSTRUCTION DU PROMPT
    # ========================================================

    def _build_prompt(
        self,
        question: str,
        role: str,
        retrieved_results: list,
        farm_context: Optional[FarmContext] = None
    ) -> dict:

        try:

            prompt_data = build_prompt(
                role=role,
                question=question,
                retrieved_results=retrieved_results,
                farm_context=farm_context
            )

            if not isinstance(prompt_data, dict):

                raise ValueError(
                    "Le Prompt Builder doit retourner un dictionnaire."
                )

            if not prompt_data.get("system_prompt"):
                raise ValueError("Le system_prompt est absent.")

            if not prompt_data.get("user_prompt"):
                raise ValueError("Le user_prompt est absent.")

            print(f"Prompt construit pour : {role}")

            print(
                "Sources documentaires :",
                len(prompt_data.get("sources", []))
            )

            return prompt_data

        except Exception as error:

            raise AgrilinkPipelineError(
                f"Erreur pendant la construction du prompt : {error}"
            ) from error

    # ========================================================
    # 3. GÉNÉRATION AVEC GEMINI
    # ========================================================

    def _generate_response(
        self,
        system_prompt: str,
        user_prompt: str,
        max_output_tokens: Optional[int] = None
    ) -> dict:

        # Utiliser le budget spécifique de l'Agent.
        # Sinon, utiliser le budget par défaut du pipeline.

        output_budget = (
            max_output_tokens
            if max_output_tokens is not None
            else self.max_tokens
        )

        if not isinstance(output_budget, int) or output_budget <= 0:

            raise AgrilinkGenerationError(
                "Le budget de génération doit être un entier positif."
            )

        print(f"Budget de sortie demandé : {output_budget} tokens")

        # ----------------------------------------------------
        # APPEL GEMINI AVEC NOUVELLES TENTATIVES
        # ----------------------------------------------------

        max_attempts = 4
        response = None

        for attempt in range(1, max_attempts + 1):

            try:

                print(
                    f"Tentative Gemini : {attempt}/{max_attempts}"
                )

                response = self.client.models.generate_content(
                    model=self.model,
                    contents=user_prompt,
                    config={
                        "system_instruction": system_prompt,
                        "max_output_tokens": output_budget,
                        "temperature": self.temperature
                    }
                )

                break

            except Exception as error:

                status_code = (
                    getattr(error, "code", None)
                    or getattr(error, "status_code", None)
                )

                if status_code in (429, 500, 502, 503, 504):

                    if attempt < max_attempts:

                        delay = 2 ** attempt

                        print(
                            f"Erreur temporaire {status_code}."
                        )

                        print(
                            f"Nouvelle tentative dans {delay} secondes..."
                        )

                        time.sleep(delay)
                        continue

                raise AgrilinkGenerationError(
                    f"Erreur pendant la génération Gemini : {error}"
                ) from error

        if response is None:

            raise AgrilinkGenerationError(
                "Gemini n'a retourné aucune réponse."
            )

        # ----------------------------------------------------
        # RÉCUPÉRATION DU TEXTE
        # ----------------------------------------------------

        answer = None

        try:
            answer = response.text

        except Exception:
            answer = None

        # Récupération alternative depuis les candidates.

        if not answer:

            candidates = getattr(
                response,
                "candidates",
                None
            ) or []

            if candidates:

                content = getattr(
                    candidates[0],
                    "content",
                    None
                )

                parts = getattr(
                    content,
                    "parts",
                    None
                ) or []

                text_parts = [
                    part.text
                    for part in parts
                    if getattr(part, "text", None)
                ]

                answer = "\n".join(text_parts)

        if not answer or not answer.strip():

            raise AgrilinkGenerationError(
                "Gemini n'a retourné aucune réponse textuelle."
            )

        # ----------------------------------------------------
        # INFORMATIONS SUR LA GÉNÉRATION
        # ----------------------------------------------------

        candidates = getattr(
            response,
            "candidates",
            None
        ) or []

        finish_reason = None

        if candidates:

            finish_reason = getattr(
                candidates[0],
                "finish_reason",
                None
            )

        usage_metadata = getattr(
            response,
            "usage_metadata",
            None
        )

        usage = {

            "prompt_tokens": getattr(
                usage_metadata,
                "prompt_token_count",
                0
            ) if usage_metadata else 0,

            "completion_tokens": getattr(
                usage_metadata,
                "candidates_token_count",
                0
            ) if usage_metadata else 0,

            "total_tokens": getattr(
                usage_metadata,
                "total_token_count",
                0
            ) if usage_metadata else 0,

            "thoughts_tokens": getattr(
                usage_metadata,
                "thoughts_token_count",
                0
            ) if usage_metadata else 0
        }

        print("\nINFORMATIONS DE GÉNÉRATION GEMINI")
        print("-" * 50)

        print(f"Modèle : {self.model}")
        print(f"Budget demandé : {output_budget}")
        print(f"Finish reason : {finish_reason}")
        print(f"Tokens entrée : {usage['prompt_tokens']}")
        print(f"Tokens sortie : {usage['completion_tokens']}")
        print(f"Tokens raisonnement : {usage['thoughts_tokens']}")
        print(f"Tokens totaux : {usage['total_tokens']}")
        print(f"Longueur de la réponse : {len(answer)} caractères")

        print("-" * 50)

        return {
            "answer": answer.strip(),
            "model": self.model,
            "usage": usage,
            "finish_reason": str(finish_reason),
            "max_output_tokens": output_budget
        }

    # ========================================================
    # 4. PIPELINE COMPLET
    # ========================================================

    def generate_answer(
        self,
        question: str,
        role: str = "farmer",
        category: Optional[str] = None,
        language: Optional[str] = None,
        retrieved_results: Optional[list] = None,
        farm_context: Optional[FarmContext] = None,
        max_output_tokens: Optional[int] = None
    ) -> dict:

        print("\n")
        print("=" * 65)
        print("DÉMARRAGE DU PIPELINE AGRILINK")
        print("=" * 65)

        if not question or not question.strip():

            raise ValueError(
                "La question ne peut pas être vide."
            )

        role = role.lower().strip()

        if role not in ("farmer", "expert"):

            raise ValueError(
                "Le rôle doit être 'farmer' ou 'expert'."
            )

        print(f"Rôle utilisateur : {role}")
        print(f"Question : {question}")

        # ----------------------------------------------------
        # ÉTAPE 1 : RECHERCHE DOCUMENTAIRE
        # ----------------------------------------------------

        print("\n[1/4] Recherche documentaire...")

        if retrieved_results is None:

            results = self._retrieve(
                question=question,
                category=category,
                language=language
            )

        else:

            results = retrieved_results

            print(
                "Passages récupérés :",
                len(results),
                "(passages fournis pour le test)"
            )

        if not results:

            print(
                "Attention : aucun passage documentaire trouvé."
            )

        # ----------------------------------------------------
        # ÉTAPE 2 : CONSTRUCTION DU PROMPT
        # ----------------------------------------------------

        print("\n[2/4] Construction du prompt...")

        prompt_data = self._build_prompt(
            question=question,
            role=role,
            retrieved_results=results,
            farm_context=farm_context
        )

        # ----------------------------------------------------
        # ÉTAPE 3 : GÉNÉRATION GEMINI
        # ----------------------------------------------------

        print("\n[3/4] Génération de la réponse avec Gemini 3...")

        generation = self._generate_response(
            system_prompt=prompt_data["system_prompt"],
            user_prompt=prompt_data["user_prompt"],
            max_output_tokens=max_output_tokens
        )

        # ----------------------------------------------------
        # ÉTAPE 4 : PRÉPARATION DU RÉSULTAT
        # ----------------------------------------------------

        print("\n[4/4] Préparation du résultat...")

        result = {

            "success": True,
            "question": question,
            "role": role,
            "answer": generation["answer"],
            "sources": prompt_data.get("sources", []),
            "model": generation["model"],
            "retrieval_count": len(results),
            "usage": generation["usage"],
            "finish_reason": generation["finish_reason"],
            "max_output_tokens": generation["max_output_tokens"]
        }

        print("\nPipeline terminé avec succès.")

        return result

    # ========================================================
    # AFFICHAGE DES RÉSULTATS
    # ========================================================

    @staticmethod
    def display_result(result: dict):

        print("\n")
        print("=" * 65)
        print("RÉSULTAT AGRILINK")
        print("=" * 65)

        print(f"\nRôle : {result.get('role')}")
        print(f"Modèle : {result.get('model')}")

        print("\nQUESTION :")
        print(result.get("question"))

        print("\nRÉPONSE :")
        print("-" * 65)
        print(result.get("answer"))
        print("-" * 65)

        print("\nSOURCES DOCUMENTAIRES :")

        sources = result.get("sources", [])

        if not sources:
            print("Aucune source documentaire.")

        for index, source in enumerate(sources, start=1):

            if isinstance(source, dict):

                document = source.get(
                    "document",
                    source.get("filename", "Document inconnu")
                )

                page_start = source.get("page_start", "?")
                page_end = source.get("page_end", page_start)

                print(
                    f"{index}. {document} "
                    f"(pages {page_start}-{page_end})"
                )

            else:

                print(f"{index}. {source}")

        print("\nINFORMATIONS TECHNIQUES :")

        print(
            f"Passages récupérés : "
            f"{result.get('retrieval_count')}"
        )

        usage = result.get("usage", {})

        print(f"Tokens entrée : {usage.get('prompt_tokens', 0)}")
        print(f"Tokens sortie : {usage.get('completion_tokens', 0)}")
        print(f"Tokens raisonnement : {usage.get('thoughts_tokens', 0)}")
        print(f"Tokens totaux : {usage.get('total_tokens', 0)}")

        print(f"Budget demandé : {result.get('max_output_tokens')}")
        print(f"Fin de génération : {result.get('finish_reason')}")

        print("=" * 65)
