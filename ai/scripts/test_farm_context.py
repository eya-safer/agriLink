import sys
from pathlib import Path

# Ajouter la racine du projet au chemin de recherche Python
PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))

from agents.farm_context import FarmContext
from rag.engine.prompt_builder import build_prompt


# Exemple d'exploitation agricole
farm = FarmContext(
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

# Exemple de passage documentaire
retrieved_results = [
    {
        "rank": 1,
        "chunk_id": "test_chunk_001",
        "text": (
            "Le jaunissement des feuilles peut être associé "
            "à plusieurs facteurs, notamment des déséquilibres "
            "nutritionnels et des problèmes d'irrigation."
        ),
        "metadata": {
            "document": "document_test.pdf",
            "page_start": 10,
            "page_end": 11,
            "language": "fr",
            "category": "fertilization"
        }
    }
]

prompt_data = build_prompt(
    role="farmer",
    question="Pourquoi mes feuilles de tomates jaunissent-elles ?",
    retrieved_results=retrieved_results,
    farm_context=farm
)

print("\n" + "=" * 65)
print("TEST FARM CONTEXT")
print("=" * 65)

print("\nVERIFICATION DES SECTIONS DU PROMPT :")

user_prompt = prompt_data["user_prompt"]

start = user_prompt.find("CONTEXTE DE L'EXPLOITATION AGRICOLE")
end = user_prompt.find("CONTEXTE DOCUMENTAIRE AGRICOLE")

print("Position début :", start)
print("Position fin :", end)

if start != -1 and end != -1 and end > start:
    print("\nCONTEXTE AGRICOLE DANS LE PROMPT :")
    print(user_prompt[start:end])
else:
    print("\nLes titres recherchés ne correspondent pas exactement.")
    print("\nPROMPT COMPLET :")
    print(user_prompt)

assert "Sousse, Tunisie" in prompt_data["user_prompt"]
assert "Tomate" in prompt_data["user_prompt"]
assert "Goutte-à-goutte" in prompt_data["user_prompt"]
assert "Jaunissement" in prompt_data["user_prompt"]

print("\nTEST RÉUSSI : le contexte agricole est bien intégré.")
