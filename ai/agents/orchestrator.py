
"""
AgriLink - AI Orchestrator

Coordonne les agents IA et dirige chaque demande
vers l'agent correspondant au profil utilisateur.

Il transmet également le contexte agricole de l'exploitation
afin de personnaliser les réponses.
"""

from typing import Optional, Union

from rag.engine.rag_pipeline import AgrilinkRAGPipeline

from agents.farm_context import FarmContext
from agents.farmer_agent import FarmerAgent
from agents.expert_agent import ExpertAgent


class AIOrchestrator:
    """
    Coordinateur central des agents IA AgriLink.

    Responsabilités :
    - Initialiser les agents Farmer et Expert.
    - Identifier l'agent correspondant au rôle utilisateur.
    - Transmettre la question et les paramètres.
    - Transmettre le contexte agricole.
    - Retourner la réponse avec les informations de traitement.
    """

    def __init__(self, rag_pipeline: AgrilinkRAGPipeline):

        if rag_pipeline is None:
            raise ValueError("Le pipeline RAG est obligatoire.")

        self.rag_pipeline = rag_pipeline

        # ----------------------------------------------------
        # INITIALISATION DES AGENTS
        # ----------------------------------------------------

        self.farmer_agent = FarmerAgent(rag_pipeline)
        self.expert_agent = ExpertAgent(rag_pipeline)

        self.agents = {
            "farmer": self.farmer_agent,
            "expert": self.expert_agent
        }

        print("\n" + "=" * 65)
        print("AGRILINK - AI ORCHESTRATOR")
        print("=" * 65)

        print("Orchestrateur initialisé avec succès.")
        print("Agents disponibles : Farmer et Expert")

        print("=" * 65)

    # ========================================================
    # VALIDATION DU CONTEXTE AGRICOLE
    # ========================================================

    @staticmethod
    def _validate_farm_context(
        farm_context: Optional[Union[FarmContext, dict]]
    ) -> Optional[FarmContext]:
        """
        Vérifie et normalise le contexte agricole.

        Accepte :
        - Un objet FarmContext.
        - Un dictionnaire provenant de l'API.
        - None si aucun contexte n'est disponible.
        """

        if farm_context is None:
            return None

        if isinstance(farm_context, FarmContext):
            return farm_context

        if isinstance(farm_context, dict):

            try:
                return FarmContext(**farm_context)

            except Exception as error:

                raise ValueError(
                    f"Contexte agricole invalide : {error}"
                ) from error

        raise TypeError(
            "farm_context doit être un objet FarmContext, "
            "un dictionnaire ou None."
        )

    # ========================================================
    # SÉLECTION ET EXÉCUTION DE L'AGENT
    # ========================================================

    def process(
        self,
        question: str,
        role: str,
        category: Optional[str] = None,
        language: Optional[str] = None,
        farm_context: Optional[Union[FarmContext, dict]] = None
    ) -> dict:
        """
        Dirige la question vers l'agent correspondant au rôle.

        Args:
            question:
                Question de l'utilisateur.

            role:
                Profil utilisateur : farmer ou expert.

            category:
                Catégorie agricole facultative.

            language:
                Langue souhaitée.

            farm_context:
                Informations de l'exploitation agricole.
                Accepte un FarmContext, un dictionnaire ou None.

        Returns:
            Réponse de l'agent avec les sources documentaires
            et les informations d'orchestration.
        """

        # ----------------------------------------------------
        # 1. VALIDATION DE LA QUESTION
        # ----------------------------------------------------

        if not isinstance(question, str) or not question.strip():

            raise ValueError(
                "La question ne peut pas être vide."
            )

        question = question.strip()

        # ----------------------------------------------------
        # 2. VALIDATION DU RÔLE
        # ----------------------------------------------------

        if not isinstance(role, str):

            raise ValueError(
                "Le rôle doit être une chaîne de caractères."
            )

        role = role.strip().lower()

        if role not in self.agents:

            raise ValueError(
                f"Rôle non reconnu : {role}. "
                "Les rôles disponibles sont : farmer, expert."
            )

        # ----------------------------------------------------
        # 3. VALIDATION DES PARAMÈTRES OPTIONNELS
        # ----------------------------------------------------

        if category is not None:

            if not isinstance(category, str):
                raise TypeError(
                    "La catégorie doit être une chaîne de caractères."
                )

            category = category.strip() or None

        if language is not None:

            if not isinstance(language, str):
                raise TypeError(
                    "La langue doit être une chaîne de caractères."
                )

            language = language.strip() or None

        # ----------------------------------------------------
        # 4. VALIDATION DU CONTEXTE AGRICOLE
        # ----------------------------------------------------

        farm_context = self._validate_farm_context(
            farm_context
        )

        # ----------------------------------------------------
        # 5. SÉLECTION DE L'AGENT
        # ----------------------------------------------------

        selected_agent = self.agents[role]

        print("\n" + "=" * 65)
        print("AGRILINK - ORCHESTRATION IA")
        print("=" * 65)

        print(f"Rôle utilisateur : {role}")
        print(f"Agent sélectionné : {selected_agent.name}")
        print(f"Question : {question}")

        print(
            "Catégorie : "
            + (category or "Non spécifiée")
        )

        print(
            "Langue : "
            + (language or "Automatique")
        )

        print(
            "Contexte agricole : "
            + ("Fourni" if farm_context is not None else "Non fourni")
        )

        print("Transmission de la demande...")

        # ----------------------------------------------------
        # 6. TRANSMISSION À L'AGENT
        # ----------------------------------------------------

        result = selected_agent.answer(
            question=question,
            category=category,
            language=language,
            farm_context=farm_context
        )

        if not isinstance(result, dict):

            raise TypeError(
                "L'agent doit retourner un dictionnaire."
            )

        if not result.get("success"):

            raise RuntimeError(
                f"{selected_agent.name} n'a pas réussi "
                "à traiter la demande."
            )

        # ----------------------------------------------------
        # 7. AJOUT DES INFORMATIONS D'ORCHESTRATION
        # ----------------------------------------------------

        agent_result = dict(result)

        agent_result.update({

            "orchestrator": "AI Orchestrator",

            "selected_agent": selected_agent.name,

            "farm_context_used": farm_context is not None

        })

        print("\nOrchestration terminée avec succès.")
        print(f"Agent utilisé : {selected_agent.name}")
        print("=" * 65)

        return agent_result
