
"""
AgriLink - Farmer Agent

Agent IA destiné aux agriculteurs.
Il fournit des conseils agricoles pratiques, simples et personnalisés
à partir des connaissances documentaires et du contexte de l'exploitation.
"""

from typing import Optional

from agents.farm_context import FarmContext
from rag.engine.rag_pipeline import AgrilinkRAGPipeline


class FarmerAgent:
    """Agent IA destiné aux agriculteurs."""

    MAX_OUTPUT_TOKENS = 4096

    def __init__(self, rag_pipeline: AgrilinkRAGPipeline):

        if rag_pipeline is None:
            raise ValueError("Le pipeline RAG est obligatoire.")

        self.rag_pipeline = rag_pipeline
        self.name = "Farmer Agent"
        self.role = "farmer"

        print("Farmer Agent initialisé.")

    def answer(
        self,
        question: str,
        category: Optional[str] = None,
        language: Optional[str] = None,
        farm_context: Optional[FarmContext] = None
    ) -> dict:

        if not isinstance(question, str) or not question.strip():

            raise ValueError(
                "La question ne peut pas être vide."
            )

        if farm_context is not None and not isinstance(
            farm_context,
            FarmContext
        ):

            raise TypeError(
                "farm_context doit être un objet FarmContext ou None."
            )

        question = question.strip()

        print("\n" + "=" * 65)
        print("AGRILINK - FARMER AGENT")
        print("=" * 65)

        print(f"Question : {question}")
        print(f"Catégorie : {category or 'Non spécifiée'}")
        print(f"Langue : {language or 'Automatique'}")

        print(
            "Contexte agricole : "
            + ("Fourni" if farm_context else "Non fourni")
        )

        print(
            f"Budget maximal de génération : "
            f"{self.MAX_OUTPUT_TOKENS} tokens"
        )

        result = self.rag_pipeline.generate_answer(
            question=question,
            role=self.role,
            category=category,
            language=language,
            farm_context=farm_context,
            max_output_tokens=self.MAX_OUTPUT_TOKENS
        )

        if not result.get("success"):

            raise RuntimeError(
                "Le Farmer Agent n'a pas réussi à générer une réponse."
            )

        agent_result = dict(result)
        agent_result["agent"] = self.name

        print("\nFarmer Agent : réponse générée avec succès.")
        print("=" * 65)

        return agent_result
