
import os
import re
import json
import hashlib
import argparse
import requests
import fitz
from pathlib import Path
from datetime import datetime, timezone
from dotenv import load_dotenv


# ============================================================
# 1. CONFIGURATION
# ============================================================

load_dotenv()

PROJECT_ROOT = Path(__file__).resolve().parent.parent

PDF_DIR = (
    PROJECT_ROOT
    / "rag"
    / "documents"
    / "agricultural_knowledge_base"
    / "PDF"
)

METADATA_DIR = (
    PROJECT_ROOT
    / "rag"
    / "documents"
    / "agricultural_knowledge_base"
    / "metadata"
)

EXTRACTED_TEXT_DIR = METADATA_DIR / "extracted_text"

CATALOG_PATH = METADATA_DIR / "catalog.json"

OLLAMA_BASE_URL = os.getenv(
    "OLLAMA_BASE_URL",
    "http://localhost:11434"
).rstrip("/")

OLLAMA_MODEL = os.getenv(
    "OLLAMA_MODEL",
    "qwen2.5:7b"
)

OLLAMA_TIMEOUT = 600

# Nombre maximum de caractères envoyés au modèle.
# On conserve des extraits répartis dans tout le document.
MAX_TEXT_CHARS = 14000

# Création des dossiers nécessaires.
PDF_DIR.mkdir(parents=True, exist_ok=True)
METADATA_DIR.mkdir(parents=True, exist_ok=True)
EXTRACTED_TEXT_DIR.mkdir(parents=True, exist_ok=True)


# ============================================================
# 2. CATÉGORIES AGRICOLES
# ============================================================

TOPICS = {
    "soil_and_pedology": {
        "description": (
            "Sols, pédologie, texture, pH, matière organique, "
            "fertilité, structure, sols salés et sodiques."
        ),
        "keywords": [
            "soil", "sol", "pedology", "pédologie",
            "soil fertility", "fertilité", "soil texture",
            "soil salinity", "sol salé", "sols salés",
            "sodic soil", "sol sodique", "pH",
            "organic matter", "matière organique"
        ]
    },

    "fertilization": {
        "description": (
            "Fertilisation, engrais, NPK, compost, "
            "nutrition végétale et carences minérales."
        ),
        "keywords": [
            "fertilizer", "fertilisation", "fertilization",
            "engrais", "compost", "NPK",
            "nutrient", "nutriment", "mineral deficiency",
            "carence", "nitrogen", "phosphorus", "potassium"
        ]
    },

    "crop_production": {
        "description": (
            "Production végétale, semis, germination, "
            "plantation, croissance, rotation et rendement."
        ),
        "keywords": [
            "crop production", "production agricole",
            "germination", "seeding", "semis",
            "plantation", "crop rotation", "rotation",
            "yield", "rendement", "plant growth",
            "croissance végétale"
        ]
    },

    "crop_guides": {
        "description": (
            "Guides techniques et itinéraires culturaux "
            "pour les différentes cultures."
        ),
        "keywords": [
            "crop guide", "culture guide",
            "itinéraire technique", "cultural practices",
            "wheat", "blé", "olive", "olivier",
            "tomato", "tomate", "potato", "pomme de terre",
            "citrus", "agrumes", "date palm", "palmier dattier"
        ]
    },

    "plant_diseases": {
        "description": (
            "Maladies des plantes, symptômes, champignons, "
            "bactéries, virus et traitements."
        ),
        "keywords": [
            "plant disease", "maladie des plantes",
            "maladie végétale", "fungus", "champignon",
            "bacteria", "bactérie", "virus",
            "symptom", "symptôme", "infection",
            "fungicide", "fongicide"
        ]
    },

    "pests_and_weeds": {
        "description": (
            "Ravageurs, insectes nuisibles, mauvaises herbes "
            "et méthodes de lutte."
        ),
        "keywords": [
            "pest", "ravageur", "insect",
            "insecte", "weed", "mauvaise herbe",
            "herbicide", "pesticide", "parasite",
            "integrated pest management",
            "lutte intégrée"
        ]
    },

    "irrigation": {
        "description": (
            "Irrigation, systèmes d'arrosage, "
            "goutte-à-goutte, drainage et gestion de l'eau."
        ),
        "keywords": [
            "irrigation", "irrigation system",
            "irrigation systems", "drip irrigation",
            "goutte à goutte", "arrosage",
            "water management", "gestion de l'eau",
            "drainage", "irrigation efficiency"
        ]
    },

    "water_quality_and_salinity": {
        "description": (
            "Qualité de l'eau, salinité, conductivité électrique, "
            "eaux salines et gestion des ressources hydriques."
        ),
        "keywords": [
            "water quality", "qualité de l'eau",
            "salinity", "salinité", "saline water",
            "eau saline", "electrical conductivity",
            "conductivité électrique", "sodium",
            "sodicity", "eau d'irrigation"
        ]
    },

    "climate_and_meteorology": {
        "description": (
            "Climat, météorologie, précipitations, température, "
            "sécheresse et changements climatiques."
        ),
        "keywords": [
            "climate", "climat", "meteorology",
            "météorologie", "rainfall", "pluviométrie",
            "precipitation", "température", "temperature",
            "drought", "sécheresse", "climate change"
        ]
    },

    "smart_agriculture": {
        "description": (
            "Agriculture intelligente, capteurs, IoT, drones, "
            "télédétection et agriculture de précision."
        ),
        "keywords": [
            "smart agriculture", "precision agriculture",
            "agriculture intelligente", "agriculture de précision",
            "IoT", "sensor", "capteur", "drone",
            "remote sensing", "télédétection",
            "artificial intelligence", "intelligence artificielle"
        ]
    },

    "harvest_and_postharvest": {
        "description": (
            "Récolte, stockage, conservation, "
            "conditionnement et qualité après récolte."
        ),
        "keywords": [
            "harvest", "récolte", "postharvest",
            "post-harvest", "après récolte",
            "storage", "stockage", "conservation",
            "packaging", "conditionnement"
        ]
    },

    "farm_management": {
        "description": (
            "Gestion des exploitations agricoles, économie agricole, "
            "coûts, rentabilité et organisation des fermes."
        ),
        "keywords": [
            "farm management", "gestion agricole",
            "farm", "exploitation agricole",
            "agricultural economics", "économie agricole",
            "economic return", "rentabilité",
            "project cost", "coût", "farm planning"
        ]
    }
}


# ============================================================
# 3. SCHÉMA JSON OBLIGATOIRE POUR OLLAMA
# ============================================================

OLLAMA_RESPONSE_SCHEMA = {
    "type": "object",
    "properties": {
        "title": {"type": "string"},
        "summary": {"type": "string"},
        "language": {"type": "string"},

        "topics": {
            "type": "array",
            "items": {
                "type": "string",
                "enum": list(TOPICS.keys())
            }
        },

        "crops": {
            "type": "array",
            "items": {"type": "string"}
        },

        "diseases": {
            "type": "array",
            "items": {"type": "string"}
        },

        "pests": {
            "type": "array",
            "items": {"type": "string"}
        },

        "agricultural_practices": {
            "type": "array",
            "items": {"type": "string"}
        },

        "confidence": {
            "type": "string",
            "enum": ["low", "medium", "high"]
        },

        "topic_scores": {
            "type": "object",
            "additionalProperties": {
                "type": "number"
            }
        },

        "needs_ocr": {"type": "boolean"}
    },

    "required": [
        "title",
        "summary",
        "language",
        "topics",
        "crops",
        "diseases",
        "pests",
        "agricultural_practices",
        "confidence",
        "topic_scores",
        "needs_ocr"
    ],

    "additionalProperties": False
}


# ============================================================
# 4. UTILITAIRES
# ============================================================

def now_iso():
    return datetime.now(timezone.utc).isoformat()


def calculate_sha256(file_path):
    sha256 = hashlib.sha256()

    with open(file_path, "rb") as file:
        for chunk in iter(lambda: file.read(1024 * 1024), b""):
            sha256.update(chunk)

    return sha256.hexdigest()


def load_catalog():
    if not CATALOG_PATH.exists():
        return []

    try:
        with open(CATALOG_PATH, "r", encoding="utf-8") as file:
            data = json.load(file)

        if not isinstance(data, list):
            print("Attention : catalogue invalide. Nouveau catalogue.")
            return []

        return data

    except (json.JSONDecodeError, OSError) as error:
        print(f"Erreur de lecture du catalogue : {error}")
        return []


def save_catalog(catalog):
    temporary_path = CATALOG_PATH.with_suffix(".tmp")

    with open(temporary_path, "w", encoding="utf-8") as file:
        json.dump(
            catalog,
            file,
            ensure_ascii=False,
            indent=4
        )

    os.replace(temporary_path, CATALOG_PATH)


def find_catalog_entry(catalog, filename):
    for entry in catalog:
        if entry.get("filename") == filename:
            return entry

    return None


def is_successfully_analyzed(entry):
    if not entry:
        return False

    if entry.get("analysis_method") not in ("ollama", "gemini"):
        return False

    return (
        bool(entry.get("summary", "").strip())
        and bool(entry.get("topics"))
        and entry.get("language") != "unknown"
    )


# ============================================================
# 5. EXTRACTION DU TEXTE PDF
# ============================================================

def extract_pdf_text(pdf_path):
    pages = []

    try:
        with fitz.open(pdf_path) as document:

            for page_number, page in enumerate(document, start=1):
                text = page.get_text("text")

                if text and text.strip():
                    pages.append({
                        "page": page_number,
                        "text": text.strip()
                    })

            page_count = len(document)

    except Exception as error:
        raise RuntimeError(
            f"Impossible de lire le PDF : {error}"
        )

    full_text = "\n\n".join(
        f"--- PAGE {item['page']} ---\n{item['text']}"
        for item in pages
    )

    return full_text, pages, page_count


def save_extracted_text(filename, text):
    output_path = EXTRACTED_TEXT_DIR / (
        Path(filename).stem + ".txt"
    )

    with open(output_path, "w", encoding="utf-8") as file:
        file.write(text)

    return output_path


# ============================================================
# 6. PRÉPARATION DU TEXTE POUR OLLAMA
# ============================================================

def prepare_text_for_model(text):
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"[ \t]+", " ", text)

    if len(text) <= MAX_TEXT_CHARS:
        return text

    section_size = MAX_TEXT_CHARS // 5

    positions = [
        0,
        len(text) // 4,
        len(text) // 2,
        (3 * len(text)) // 4,
        max(0, len(text) - section_size)
    ]

    excerpts = []

    for position in positions:
        excerpt = text[position:position + section_size]

        if excerpt.strip():
            excerpts.append(excerpt)

    return "\n\n[EXTRAIT DU DOCUMENT]\n\n".join(excerpts)


# ============================================================
# 7. CONSTRUCTION DU PROMPT
# ============================================================

def build_analysis_prompt(text):

    categories = "\n".join(
        f"- {key}: {value['description']}"
        for key, value in TOPICS.items()
    )

    return f"""
Tu es un expert en agronomie, agriculture et analyse documentaire.

Tu dois analyser le document fourni et extraire ses informations.

CATÉGORIES AGRICOLES DISPONIBLES :

{categories}

INSTRUCTIONS :

1. Identifie le titre réel du document.
2. Écris un résumé fidèle et informatif.
3. Détecte la langue principale du document.
4. Identifie toutes les catégories pertinentes.
5. Les catégories doivent être choisies parmi les identifiants
   exacts fournis dans le schéma JSON.
6. Identifie les cultures réellement mentionnées.
7. Identifie les maladies réellement mentionnées.
8. Identifie les ravageurs réellement mentionnés.
9. Identifie les pratiques agricoles réellement mentionnées.
10. N'invente aucune information.
11. Si une information est absente, utilise une liste vide.
12. Le résumé doit être rédigé dans la langue principale du document.
13. topic_scores doit contenir un score de 0 à 1 pour chaque
    catégorie sélectionnée.
14. Ne sélectionne pas une catégorie uniquement parce qu'un mot
    apparaît une seule fois.

EXEMPLES :

- Un document sur les sols salés doit être évalué pour
  soil_and_pedology et water_quality_and_salinity.

- Un document sur l'irrigation doit être évalué pour irrigation
  et les autres catégories réellement pertinentes.

- Un document sur les maladies des plantes doit être évalué
  pour plant_diseases.

- Un document sur la rentabilité d'une exploitation agricole
  doit être évalué pour farm_management.

IMPORTANT :

Tu dois analyser le contenu agricole du document.
Ne transforme pas les tableaux financiers en une réponse
sans rapport avec le document.
Ne retourne pas de questions, de réponses à des questions,
de tableaux de données ou de texte extérieur au JSON.

DOCUMENT :

{text}

Retourne uniquement un objet JSON conforme au schéma fourni.
"""


# ============================================================
# 8. CONNEXION OLLAMA
# ============================================================

def check_ollama_connection():

    try:
        response = requests.get(
            f"{OLLAMA_BASE_URL}/api/tags",
            timeout=15
        )

        response.raise_for_status()

        models = response.json().get("models", [])

        installed_models = [
            model.get("name", "")
            for model in models
        ]

        if not any(
            name == OLLAMA_MODEL
            or name.startswith(OLLAMA_MODEL + ":")
            for name in installed_models
        ):
            raise RuntimeError(
                f"Modèle {OLLAMA_MODEL} non installé.\n"
                "Exécute : ollama pull " + OLLAMA_MODEL
            )

        print("Connexion Ollama initialisée.")
        print(f"Modèle demandé : {OLLAMA_MODEL}")
        print("Modèle disponible.")

        return True

    except requests.RequestException as error:
        raise RuntimeError(
            "Impossible de contacter Ollama. "
            "Vérifie qu'Ollama est démarré.\n"
            f"Détail : {error}"
        )


# ============================================================
# 9. VALIDATION DE LA RÉPONSE
# ============================================================

def validate_analysis_result(result):

    if not isinstance(result, dict):
        raise ValueError("La réponse n'est pas un objet JSON.")

    required_fields = [
        "title",
        "summary",
        "language",
        "topics",
        "crops",
        "diseases",
        "pests",
        "agricultural_practices",
        "confidence",
        "topic_scores",
        "needs_ocr"
    ]

    missing_fields = [
        field
        for field in required_fields
        if field not in result
    ]

    if missing_fields:
        raise ValueError(
            f"Champs manquants : {missing_fields}"
        )

    if not isinstance(result["summary"], str):
        raise ValueError("Le résumé n'est pas une chaîne.")

    if not result["summary"].strip():
        raise ValueError("Le résumé est vide.")

    if not isinstance(result["topics"], list):
        raise ValueError("topics doit être une liste.")

    valid_topics = set(TOPICS.keys())

    topics = [
        topic
        for topic in result["topics"]
        if isinstance(topic, str) and topic in valid_topics
    ]

    if not topics:
        raise ValueError(
            "Aucune catégorie agricole valide détectée."
        )

    for field in [
        "crops",
        "diseases",
        "pests",
        "agricultural_practices"
    ]:
        if not isinstance(result[field], list):
            raise ValueError(f"{field} doit être une liste.")

    if not isinstance(result["topic_scores"], dict):
        raise ValueError("topic_scores doit être un objet.")

    result["topics"] = list(dict.fromkeys(topics))

    result["confidence"] = (
        result["confidence"]
        if result["confidence"] in ["low", "medium", "high"]
        else "medium"
    )

    if not isinstance(result["language"], str):
        raise ValueError("La langue est invalide.")

    if not result["language"].strip():
        raise ValueError("La langue est vide.")

    if not isinstance(result["needs_ocr"], bool):
        raise ValueError("needs_ocr doit être un booléen.")

    return result


# ============================================================
# 10. ANALYSE AVEC OLLAMA
# ============================================================

def analyze_with_ollama(text):

    prepared_text = prepare_text_for_model(text)
    prompt = build_analysis_prompt(prepared_text)

    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "format": OLLAMA_RESPONSE_SCHEMA,
        "stream": False,
        "keep_alive": "5m",
        "options": {
            "temperature": 0,
            "num_ctx": 8192
        }
    }

    response = requests.post(
        f"{OLLAMA_BASE_URL}/api/generate",
        json=payload,
        timeout=(15, OLLAMA_TIMEOUT)
    )

    response.raise_for_status()

    response_data = response.json()
    content = response_data.get("response", "")

    if not content:
        raise ValueError("Réponse vide d'Ollama.")

    result = json.loads(content)

    print("\n  -> Catégories retournées par Qwen :")
    print("  ", result.get("topics"))

    result = validate_analysis_result(result)

    result["analysis_method"] = "ollama"

    return result


# ============================================================
# 11. CLASSIFICATION LOCALE DE SECOURS
# ============================================================

def analyze_locally(text):

    text_lower = text.lower()

    topics = []
    topic_scores = {}

    for topic_id, topic_data in TOPICS.items():

        keywords = topic_data["keywords"]

        matches = [
            keyword
            for keyword in keywords
            if keyword.lower() in text_lower
        ]

        if matches:
            topics.append(topic_id)

            score = min(
                len(matches) / 5,
                1.0
            )

            topic_scores[topic_id] = round(score, 2)

    if not topics:
        topics = ["crop_production"]

    return {
        "title": "",
        "summary": (
            "Analyse locale automatique. "
            "Une vérification manuelle ou une analyse IA "
            "est nécessaire pour obtenir un résumé fiable."
        ),
        "language": "unknown",
        "topics": topics,
        "crops": [],
        "diseases": [],
        "pests": [],
        "agricultural_practices": [],
        "confidence": "low",
        "topic_scores": topic_scores,
        "needs_ocr": False,
        "analysis_method": "local_fallback"
    }


# ============================================================
# 12. ANALYSE D'UN PDF
# ============================================================

def analyze_pdf(pdf_path, catalog, force=False):

    filename = pdf_path.name

    print(f"\nAnalyse : {filename}")

    existing_entry = find_catalog_entry(catalog, filename)

    if (
        existing_entry
        and is_successfully_analyzed(existing_entry)
        and not force
    ):
        print("  -> Déjà analysé. Ignoré.")
        return "skipped"

    try:

        full_text, pages, page_count = extract_pdf_text(pdf_path)

        if not full_text.strip():
            raise ValueError("Aucun texte extractible dans le PDF.")

        extracted_text_path = save_extracted_text(
            filename,
            full_text
        )

        sha256 = calculate_sha256(pdf_path)

        try:
            result = analyze_with_ollama(full_text)

            print("  -> Analyse Ollama réussie.")

        except Exception as error:

            print(f"  -> Échec de l'analyse Ollama : {error}")
            print("  -> Activation de la classification locale.")

            result = analyze_locally(full_text)

        entry = {
            "filename": filename,

            "file_path": str(
                pdf_path.relative_to(PROJECT_ROOT)
            ),

            "sha256": sha256,

            "page_count": page_count,

            "extracted_pages": len(pages),

            "text_length": len(full_text),

            "extracted_text_path": str(
                extracted_text_path.relative_to(PROJECT_ROOT)
            ),

            "title": result.get("title", ""),

            "summary": result.get("summary", ""),

            "language": result.get("language", "unknown"),

            "topics": result.get("topics", []),

            "crops": result.get("crops", []),

            "diseases": result.get("diseases", []),

            "pests": result.get("pests", []),

            "agricultural_practices": result.get(
                "agricultural_practices",
                []
            ),

            "confidence": result.get("confidence", "low"),

            "topic_scores": result.get("topic_scores", {}),

            "analysis_method": result.get(
                "analysis_method",
                "local_fallback"
            ),

            "needs_ocr": result.get("needs_ocr", False),

            "analyzed_at": now_iso()
        }

        # Remplacer l'ancienne entrée si elle existe.
        if existing_entry:
            index = catalog.index(existing_entry)
            catalog[index] = entry
        else:
            catalog.append(entry)

        # Sauvegarde immédiate après chaque document.
        save_catalog(catalog)

        print(
            f"  -> {entry['analysis_method']} | "
            f"{len(entry['topics'])} thème(s) | "
            f"{page_count} page(s)"
        )

        return entry["analysis_method"]

    except Exception as error:

        print(f"  -> Erreur PDF : {error}")

        return "error"


# ============================================================
# 13. STATISTIQUES DU CATALOGUE
# ============================================================

def display_statistics(catalog, processed, skipped, errors):

    gemini_count = sum(
        1 for item in catalog
        if item.get("analysis_method") == "gemini"
    )

    ollama_count = sum(
        1 for item in catalog
        if item.get("analysis_method") == "ollama"
    )

    local_count = sum(
        1 for item in catalog
        if item.get("analysis_method") == "local_fallback"
    )

    ocr_count = sum(
        1 for item in catalog
        if item.get("needs_ocr")
    )

    print("\n" + "=" * 65)
    print("ANALYSE TERMINÉE")
    print("=" * 65)

    print(f"PDF traités pendant cette exécution : {processed}")
    print(f"PDF ignorés : {skipped}")
    print(f"PDF en erreur : {errors}")

    print("\nÉTAT GLOBAL DU CATALOGUE")

    print(f"Documents dans le catalogue : {len(catalog)}")
    print(f"Analyses Gemini : {gemini_count}")
    print(f"Analyses Ollama : {ollama_count}")
    print(f"Classifications locales : {local_count}")
    print(f"PDF nécessitant un OCR : {ocr_count}")

    print(f"\nCatalogue : {CATALOG_PATH}")
    print(f"Textes extraits : {EXTRACTED_TEXT_DIR}")


# ============================================================
# 14. PROGRAMME PRINCIPAL
# ============================================================

def main():

    parser = argparse.ArgumentParser(
        description="Analyse de la base documentaire AgriLink"
    )

    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Nombre maximum de PDF à traiter."
    )

    parser.add_argument(
        "--force",
        action="store_true",
        help="Réanalyser les PDF sélectionnés."
    )

    parser.add_argument(
        "--no-ai",
        action="store_true",
        help="Utiliser uniquement la classification locale."
    )

    args = parser.parse_args()

    print("=" * 65)
    print("AGRILINK - ANALYSE DE LA BASE DOCUMENTAIRE")
    print("=" * 65)

    pdf_files = sorted(PDF_DIR.glob("*.pdf"))

    if not pdf_files:
        print(f"Aucun PDF trouvé dans : {PDF_DIR}")
        return

    if args.limit is not None:
        pdf_files = pdf_files[:args.limit]

    print(f"PDF sélectionnés : {len(pdf_files)}")

    if not args.no_ai:
        check_ollama_connection()

    if args.force:
        print("Mode FORCE : réanalyse des PDF sélectionnés.")

    catalog = load_catalog()

    processed = 0
    skipped = 0
    errors = 0

    for index, pdf_path in enumerate(pdf_files, start=1):

        print(
            f"\n[{index}/{len(pdf_files)}] {pdf_path.name}"
        )

        if args.no_ai:

            # Mode local uniquement.
            original_function = analyze_with_ollama

            try:
                globals()["analyze_with_ollama"] = (
                    lambda text: (_ for _ in ()).throw(
                        RuntimeError("Mode local demandé.")
                    )
                )

                result = analyze_pdf(
                    pdf_path,
                    catalog,
                    force=args.force
                )

            finally:
                globals()["analyze_with_ollama"] = original_function

        else:

            result = analyze_pdf(
                pdf_path,
                catalog,
                force=args.force
            )

        if result == "skipped":
            skipped += 1

        elif result == "error":
            errors += 1

        else:
            processed += 1

    display_statistics(
        catalog,
        processed,
        skipped,
        errors
    )


if __name__ == "__main__":
    main()
