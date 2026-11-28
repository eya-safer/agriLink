
import sys
from pathlib import Path

# Ajouter la racine du projet au chemin de recherche Python
PROJECT_ROOT = Path(__file__).resolve().parents[1]

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from agents.farm_context import FarmContext
from rag.engine.rag_pipeline import AgrilinkRAGPipeline


def main():
    print("=" * 70)
    print("AGRILINK - TEST RAG AVEC FARM CONTEXT")
    print("=" * 70)

    try:
        # 1. Initialisation du pipeline
        print("\n[1/5] Initialisation du pipeline...")

        pipeline = AgrilinkRAGPipeline(
            top_k=5,
            temperature=0.3,
            max_tokens=1500
        )

        # 2. Création du contexte agricole
        print("\n[2/5] Création du contexte agricole...")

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

        print("Contexte agricole :")
        for key, value in farm_context.model_dump(
            exclude_none=True
        ).items():
            print(f"  - {key} : {value}")

        # 3. Question adaptée à l'exploitation
        question = (
            "Mes plants de tomates Rio Grande présentent un "
            "jaunissement des feuilles inférieures pendant la "
            "floraison. Quelles sont les causes possibles et "
            "quelles actions dois-je entreprendre pour améliorer "
            "la santé de mes plants et la fertilité de mon sol ?"
        )

        print("\n[3/5] Question posée :")
        print(question)

        # 4. Recherche RAG + contexte agricole + génération Gemini
        print("\n[4/5] Exécution du pipeline complet...")
        print("Recherche dans ChromaDB et génération avec Gemini...")

        result = pipeline.generate_answer(
            question=question,
            role="farmer",
            farm_context=farm_context
        )

        # 5. Affichage et validation du résultat
        print("\n[5/5] Résultat du pipeline")
        print("=" * 70)

        pipeline.display_result(result)

        if result.get("success"):
            print("\n" + "=" * 70)
            print("TEST RAG + FARM CONTEXT RÉUSSI !")
            print("=" * 70)

            print("\nInformations de validation :")
            print("- Génération Gemini : réussie")
            print("- Contexte agricole : transmis au pipeline")
            print("- Recherche documentaire : exécutée")
            print("- Agent demandé : Farmer")

            print(
                "\nVérifie dans la réponse que les conseils "
                "tiennent compte de la tomate, du sol argileux, "
                "du goutte-à-goutte et des symptômes."
            )

        else:
            print("\nÉCHEC : le pipeline a retourné un résultat invalide.")
            print(result)

    except Exception as error:
        print("\n" + "=" * 70)
        print("ÉCHEC DU TEST RAG + FARM CONTEXT")
        print("=" * 70)
        print(f"Erreur : {error}")
        raise


if __name__ == "__main__":
    main()
