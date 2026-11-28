
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from agents.farm_context import FarmContext
from agents.expert_agent import ExpertAgent
from rag.engine.rag_pipeline import AgrilinkRAGPipeline


def main():

    print("=" * 70)
    print("AGRILINK - TEST EXPERT AGENT AVEC FARM CONTEXT")
    print("=" * 70)

    try:
        # 1. Initialisation du pipeline RAG
        print("\n[1/4] Initialisation du pipeline RAG...")

        pipeline = AgrilinkRAGPipeline(
            top_k=5,
            temperature=0.3,
            max_tokens=4096
        )

        # 2. Initialisation de l'Expert Agent
        print("\n[2/4] Initialisation de l'Expert Agent...")

        expert_agent = ExpertAgent(rag_pipeline=pipeline)

        # 3. Création du contexte agricole
        farm_context = FarmContext(
            location="Sousse, Tunisie",
            crop="Tomate",
            variety="Rio Grande",
            area=2,
            area_unit="ha",
            soil_type="Argileux",
            soil_ph=7.5,
            irrigation_method="Goutte-à-goutte",
            growth_stage="Floraison",
            symptoms="Jaunissement des feuilles inférieures"
        )

        question = (
            "Réalisez une analyse agronomique du jaunissement "
            "des feuilles inférieures de la tomate pendant la "
            "floraison. Analysez les causes nutritionnelles et "
            "les facteurs liés au sol et à l'irrigation. "
            "Proposez une démarche de diagnostic et des "
            "recommandations techniques adaptées à cette exploitation."
        )

        print("\n[3/4] Question posée :")
        print(question)

        # 4. Exécution de l'Expert Agent
        print("\n[4/4] Exécution de l'Expert Agent...")

        result = expert_agent.answer(
            question=question,
            farm_context=farm_context
        )

        print("\n" + "=" * 70)
        print("RÉSULTAT EXPERT AGENT")
        print("=" * 70)

        pipeline.display_result(result)

        if result.get("success"):
            print("\n" + "=" * 70)
            print("TEST EXPERT AGENT + FARM CONTEXT RÉUSSI !")
            print("=" * 70)

            print("Agent :", result.get("agent"))
            print("Modèle :", result.get("model"))
            print(
                "Passages récupérés :",
                result.get("retrieval_count")
            )

        else:
            print("\nÉCHEC DU TEST")
            print(result)

    except Exception as error:

        print("\n" + "=" * 70)
        print("ÉCHEC DU TEST EXPERT AGENT")
        print("=" * 70)

        print("Erreur :", error)
        raise


if __name__ == "__main__":
    main()
