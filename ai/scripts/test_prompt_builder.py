import sys
from pathlib import Path

# Ajouter la racine du projet au chemin de recherche Python
PROJECT_ROOT = Path(__file__).resolve().parent.parent

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))


from rag.engine.prompt_builder import (
    build_farmer_prompt,
    build_expert_prompt,
    display_prompt,
)


from rag.engine.prompt_builder import (
    build_farmer_prompt,
    build_expert_prompt,
    display_prompt,
)


# Exemple de résultats similaires à ceux du Retriever
fake_results = [
    {
        "rank": 1,
        "chunk_id": "chunk_001",
        "text": (
            "La fertilité du sol dépend notamment de sa teneur "
            "en matière organique, de son pH et de la disponibilité "
            "des éléments nutritifs."
        ),
        "metadata": {
            "document": "GUIDE DE FERTILISATION.pdf",
            "filename": "GUIDE DE FERTILISATION.pdf",
            "page_start": 12,
            "page_end": 14,
            "language": "fr",
            "category": "fertilization",
            "crops": ["tomate", "poivron"],
            "diseases": [],
            "pests": [],
            "agricultural_practices": ["analyse du sol"],
        },
        "source": {
            "document": "GUIDE DE FERTILISATION.pdf",
            "page_start": 12,
            "page_end": 14,
            "language": "fr",
            "category": "fertilization",
        },
        "similarity": 0.85,
    },
    {
        "rank": 2,
        "chunk_id": "chunk_002",
        "text": (
            "Soil analysis is recommended before determining "
            "fertilizer requirements for a crop."
        ),
        "metadata": {
            "document": "SOIL FERTILITY MANAGEMENT.pdf",
            "page_start": 25,
            "page_end": 26,
            "language": "en",
            "category": "soil_and_pedology",
            "crops": ["vegetables"],
            "diseases": [],
            "pests": [],
            "agricultural_practices": ["soil analysis"],
        },
        "source": {
            "document": "SOIL FERTILITY MANAGEMENT.pdf",
            "page_start": 25,
            "page_end": 26,
            "language": "en",
            "category": "soil_and_pedology",
        },
        "similarity": 0.79,
    },
]


question = (
    "Comment améliorer la fertilité de mon sol "
    "pour cultiver des tomates ?"
)


# ============================================================
# TEST FARMER
# ============================================================

print("\n\nTEST 1 : FARMER")

farmer_prompt = build_farmer_prompt(
    question=question,
    retrieved_results=fake_results
)

display_prompt(farmer_prompt)

print("\nDébut du prompt Farmer :")
print(farmer_prompt["system_prompt"][:1000])

print("\nContexte documentaire Farmer :")
print(farmer_prompt["context"][:2000])


# ============================================================
# TEST EXPERT
# ============================================================

print("\n\nTEST 2 : EXPERT")

expert_prompt = build_expert_prompt(
    question=question,
    retrieved_results=fake_results
)

display_prompt(expert_prompt)

print("\nDébut du prompt Expert :")
print(expert_prompt["system_prompt"][:1000])


# ============================================================
# TEST DES SOURCES
# ============================================================

print("\n\nTEST 3 : REFERENCES DOCUMENTAIRES")

for source in farmer_prompt["sources"]:
    print(source)


# ============================================================
# VALIDATIONS
# ============================================================

assert farmer_prompt["role"] == "farmer"
assert expert_prompt["role"] == "expert"

assert len(farmer_prompt["sources"]) == 2
assert len(expert_prompt["sources"]) == 2

assert "FARMER" in farmer_prompt["system_prompt"]
assert "EXPERT" in expert_prompt["system_prompt"]

assert "GUIDE DE FERTILISATION.pdf" in farmer_prompt["context"]
assert "SOIL FERTILITY MANAGEMENT.pdf" in farmer_prompt["context"]

assert "Pages 12 à 14" in farmer_prompt["context"]

print("\n" + "=" * 65)
print("TOUS LES TESTS SONT REUSSIS !")
print("=" * 65)
