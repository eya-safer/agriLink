
"""
AgriLink - Test du moteur Retriever
-----------------------------------
Permet de tester la recherche sémantique dans ChromaDB.

Exemples :
python scripts/test_retriever.py
python scripts/test_retriever.py --query "Comment irriguer les tomates ?"
python scripts/test_retriever.py --query "How to irrigate tomatoes?"
python scripts/test_retriever.py --category irrigation
python scripts/test_retriever.py --language fr
"""

import argparse
import sys
from pathlib import Path


# Ajouter la racine du projet au chemin Python
PROJECT_ROOT = Path(__file__).resolve().parents[1]

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))


from rag.engine.retriever import AgrilinkRetriever


# ============================================================
# QUESTIONS DE TEST
# ============================================================

DEFAULT_QUESTION = (
    "Comment améliorer la fertilité du sol "
    "et choisir les bons engrais pour les cultures ?"
)


# ============================================================
# PROGRAMME PRINCIPAL
# ============================================================

def main():

    parser = argparse.ArgumentParser(
        description="Test du Retriever AgriLink"
    )

    parser.add_argument(
        "--query",
        type=str,
        default=DEFAULT_QUESTION,
        help="Question agricole à rechercher."
    )

    parser.add_argument(
        "--top-k",
        type=int,
        default=5,
        help="Nombre de passages à récupérer."
    )

    parser.add_argument(
        "--language",
        type=str,
        choices=["fr", "en", "ar"],
        default=None,
        help="Filtrer les documents par langue."
    )

    parser.add_argument(
        "--category",
        type=str,
        default=None,
        help="Filtrer par catégorie agricole."
    )

    args = parser.parse_args()

    if args.top_k <= 0:
        parser.error("--top-k doit être supérieur à 0.")

    if not args.query.strip():
        parser.error("--query ne peut pas être vide.")

    print("\n")
    print("=" * 75)
    print("AGRILINK - TEST DU RETRIEVER")
    print("=" * 75)

    print(f"\nQuestion : {args.query}")
    print(f"Nombre de résultats demandé : {args.top_k}")

    if args.language:
        print(f"Filtre langue : {args.language}")

    if args.category:
        print(f"Filtre catégorie : {args.category}")

    try:

        # 1. Initialiser le moteur
        retriever = AgrilinkRetriever()

        # 2. Effectuer la recherche
        results = retriever.search(
            question=args.query,
            top_k=args.top_k,
            language=args.language,
            category=args.category
        )

        # 3. Afficher les résultats
        retriever.display_results(results)

        if results:
            print("\nTEST REUSSI : recherche effectuée.")
        else:
            print(
                "\nRECHERCHE TERMINEE : "
                "aucun passage trouvé avec ces filtres."
            )

    except Exception as error:

        print("\nERREUR PENDANT LE TEST")
        print("-" * 75)
        print(str(error))

        sys.exit(1)


if __name__ == "__main__":
    main()
