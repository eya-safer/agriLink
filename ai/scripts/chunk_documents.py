
import argparse
import hashlib
import json
import re
import sys

from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import tiktoken
from langdetect import detect, LangDetectException


# ============================================================
# AGRILINK - CONFIGURATION
# ============================================================

PROJECT_ROOT = Path(__file__).resolve().parent.parent

KNOWLEDGE_BASE_DIR = (
    PROJECT_ROOT
    / "rag"
    / "documents"
    / "agricultural_knowledge_base"
)

METADATA_DIR = KNOWLEDGE_BASE_DIR / "metadata"

CATALOG_PATH = METADATA_DIR / "catalog.json"

CLEANED_TEXT_DIR = METADATA_DIR / "cleaned_text"

CHUNKS_DIR = METADATA_DIR / "chunks"

CHUNKS_PATH = CHUNKS_DIR / "chunks.jsonl"

REPORT_PATH = CHUNKS_DIR / "chunking_report.json"

DEFAULT_CHUNK_SIZE = 600
DEFAULT_OVERLAP = 100

PAGE_MARKER_PATTERN = re.compile(
    r"(?m)^\s*---\s*PAGE\s+(\d+)\s*---\s*$"
)

TOKENIZER = tiktoken.get_encoding("cl100k_base")


# ============================================================
# AFFICHAGE
# ============================================================

def print_header():

    print("=" * 65)
    print("AGRILINK - CHUNKING DES DOCUMENTS AGRICOLES")
    print("=" * 65)


# ============================================================
# CHARGEMENT ET SAUVEGARDE DU CATALOGUE
# ============================================================

def load_catalog():

    if not CATALOG_PATH.exists():

        raise FileNotFoundError(
            f"Catalogue introuvable : {CATALOG_PATH}"
        )

    with open(CATALOG_PATH, "r", encoding="utf-8") as file:

        catalog = json.load(file)

    if isinstance(catalog, list):

        return catalog, "list"

    if isinstance(catalog, dict):

        for key in ("documents", "files", "items"):

            if isinstance(catalog.get(key), list):

                return catalog[key], key

    raise ValueError(
        "Format de catalog.json non reconnu."
    )


def save_catalog(catalog, catalog_format):

    if catalog_format == "list":

        data = catalog

    else:

        with open(CATALOG_PATH, "r", encoding="utf-8") as file:

            data = json.load(file)

        data[catalog_format] = catalog

    with open(CATALOG_PATH, "w", encoding="utf-8") as file:

        json.dump(
            data,
            file,
            ensure_ascii=False,
            indent=4
        )


# ============================================================
# INFORMATIONS GENERALES DU DOCUMENT
# ============================================================

def get_filename(document):

    return (
        document.get("filename")
        or document.get("file_name")
        or document.get("name")
        or document.get("pdf_filename")
        or "document_inconnu.pdf"
    )


def get_list_metadata(document, key):
    """
    Récupère une liste de métadonnées du catalogue.
    """

    value = document.get(key, [])

    if isinstance(value, str):

        value = [value]

    if not isinstance(value, list):

        return []

    result = []

    for item in value:

        if isinstance(item, str) and item.strip():

            result.append(item.strip())

    return result


# ============================================================
# GESTION DES THEMES
# ============================================================

def get_topics(document):
    """
    Récupère tous les thèmes du document.

    Exemple :
    [
        "irrigation",
        "crop_production",
        "farm_management"
    ]
    """

    raw_topics = document.get("topics", [])

    if isinstance(raw_topics, str):

        raw_topics = [raw_topics]

    if not isinstance(raw_topics, list):

        return []

    topics = []

    for topic in raw_topics:

        if isinstance(topic, str) and topic.strip():

            topic = topic.strip().lower()

            if topic not in topics:

                topics.append(topic)

    return topics


def get_category(document):
    """
    Détermine la catégorie principale.

    Priorité :
    1. Catégorie explicite dans le catalogue.
    2. Thème ayant le meilleur topic_score.
    3. Premier thème disponible.
    4. uncategorized.
    """

    direct_category = (
        document.get("category")
        or document.get("category_id")
        or document.get("categorie")
        or document.get("classification")
    )

    if isinstance(direct_category, str):

        if direct_category.strip():

            return direct_category.strip().lower()

    topics = get_topics(document)

    if not topics:

        return "uncategorized"

    topic_scores = document.get("topic_scores", {})

    if isinstance(topic_scores, dict):

        scored_topics = [
            topic
            for topic in topics
            if isinstance(
                topic_scores.get(topic),
                (int, float)
            )
        ]

        if scored_topics:

            return max(
                scored_topics,
                key=lambda topic: topic_scores[topic]
            )

    return topics[0]


# ============================================================
# NORMALISATION DES LANGUES
# ============================================================

def normalize_language(language):
    """
    Convertit les différentes écritures des langues
    vers des codes ISO cohérents.

    Français  -> fr
    English   -> en
    Arabic    -> ar
    """

    if not isinstance(language, str):

        return "unknown"

    language = language.strip().lower()

    language_mapping = {

        # Français
        "fr": "fr",
        "français": "fr",
        "francais": "fr",
        "french": "fr",

        # Anglais
        "en": "en",
        "english": "en",
        "anglais": "en",

        # Arabe
        "ar": "ar",
        "arabic": "ar",
        "arabe": "ar",
        "العربية": "ar",

    }

    return language_mapping.get(language, "unknown")


def detect_document_language(text):
    """
    Détecte automatiquement la langue du document
    lorsque le catalogue ne fournit pas une langue fiable.
    """

    sample = re.sub(
        r"\s+",
        " ",
        text
    ).strip()

    if len(sample) < 100:

        return "unknown"

    try:

        detected_language = detect(
            sample[:10000]
        )

        return normalize_language(
            detected_language
        )

    except LangDetectException:

        return "unknown"


def get_document_language(document, text):
    """
    Utilise en priorité la langue du catalogue.

    Si la langue est absente ou inconnue,
    effectue une détection automatique.
    """

    catalog_language = normalize_language(
        document.get("language")
    )

    if catalog_language != "unknown":

        return catalog_language

    return detect_document_language(text)


# ============================================================
# RESOLUTION DU CHEMIN DU TEXTE NETTOYE
# ============================================================

def resolve_cleaned_path(document):
    """
    Recherche le texte nettoyé :

    1. cleaned_text_path du catalogue.
    2. cleaned_path si disponible.
    3. Nom du PDF dans le dossier cleaned_text.
    """

    stored_path = (
        document.get("cleaned_text_path")
        or document.get("cleaned_path")
    )

    if stored_path:

        path = Path(stored_path)

        if path.is_absolute() and path.exists():

            return path

        candidates = [

            PROJECT_ROOT / path,

            METADATA_DIR / path,

            CLEANED_TEXT_DIR / path.name,

        ]

        for candidate in candidates:

            if candidate.exists():

                return candidate

    filename = get_filename(document)

    fallback = (
        CLEANED_TEXT_DIR
        / (Path(filename).stem + ".txt")
    )

    if fallback.exists():

        return fallback

    return None


# ============================================================
# EXTRACTION DES PAGES
# ============================================================

def extract_pages(text):
    """
    Découpe le texte en pages à partir des marqueurs :

    --- PAGE 1 ---
    --- PAGE 2 ---
    etc.

    Retourne une liste de couples :
    (numero_page, texte).
    """

    matches = list(
        PAGE_MARKER_PATTERN.finditer(text)
    )

    if not matches:

        return [(1, text.strip())]

    pages = []

    for index, match in enumerate(matches):

        page_number = int(match.group(1))

        start = match.end()

        if index + 1 < len(matches):

            end = matches[index + 1].start()

        else:

            end = len(text)

        page_text = text[start:end].strip()

        if page_text:

            pages.append(
                (page_number, page_text)
            )

    return pages


# ============================================================
# CONSTRUCTION DU FLUX DE TOKENS
# ============================================================

def build_token_stream(pages):
    """
    Transforme les pages en un flux de tokens.

    Chaque token conserve son numéro de page.
    """

    all_tokens = []

    token_pages = []

    for page_number, page_text in pages:

        page_tokens = TOKENIZER.encode(
            page_text
        )

        if not page_tokens:

            continue

        all_tokens.extend(page_tokens)

        token_pages.extend(
            [page_number] * len(page_tokens)
        )

        # Séparateur entre les pages
        separator_tokens = TOKENIZER.encode("\n")

        all_tokens.extend(separator_tokens)

        token_pages.extend(
            [page_number] * len(separator_tokens)
        )

    return all_tokens, token_pages


# ============================================================
# CREATION DES CHUNKS
# ============================================================

def create_chunks(
    document,
    text,
    chunk_size=DEFAULT_CHUNK_SIZE,
    overlap=DEFAULT_OVERLAP
):

    filename = get_filename(document)

    # Catégorie principale
    category = get_category(document)

    # Tous les thèmes
    topics = get_topics(document)

    # Scores des thèmes
    topic_scores = document.get(
        "topic_scores",
        {}
    )

    if not isinstance(topic_scores, dict):

        topic_scores = {}

    # Métadonnées agricoles
    crops = get_list_metadata(
        document,
        "crops"
    )

    diseases = get_list_metadata(
        document,
        "diseases"
    )

    pests = get_list_metadata(
        document,
        "pests"
    )

    agricultural_practices = get_list_metadata(
        document,
        "agricultural_practices"
    )

    # Langue normalisée
    language = get_document_language(
        document,
        text
    )

    # Extraction des pages
    pages = extract_pages(text)

    # Construction du flux de tokens
    all_tokens, token_pages = build_token_stream(
        pages
    )

    chunks = []

    if not all_tokens:

        return chunks, language, len(pages)

    step = chunk_size - overlap

    if step <= 0:

        raise ValueError(
            "La taille du chunk doit être supérieure à l'overlap."
        )

    start = 0

    chunk_index = 1

    while start < len(all_tokens):

        end = min(
            start + chunk_size,
            len(all_tokens)
        )

        chunk_tokens = all_tokens[start:end]

        chunk_text = TOKENIZER.decode(
            chunk_tokens
        ).strip()

        if chunk_text:

            covered_pages = token_pages[start:end]

            page_start = min(covered_pages)

            page_end = max(covered_pages)

            # Création d'un identifiant unique
            chunk_hash = hashlib.sha1(
                (
                    filename
                    + str(chunk_index)
                    + chunk_text
                ).encode("utf-8")
            ).hexdigest()[:12]

            chunk_id = f"agrilink_{chunk_hash}"

            chunk = {

                "chunk_id": chunk_id,

                "text": chunk_text,

                "document": filename,

                # Catégorie principale
                "category": category,

                # Tous les thèmes
                "topics": topics,

                # Scores de classification
                # Stockés sous forme JSON pour
                # faciliter la compatibilité des métadonnées
                "topic_scores": json.dumps(
                    topic_scores,
                    ensure_ascii=False
                ),

                # Informations agricoles
                "crops": crops,

                "diseases": diseases,

                "pests": pests,

                "agricultural_practices": agricultural_practices,

                # Langue
                "language": language,

                # Pages couvertes
                "page_start": page_start,

                "page_end": page_end,

                # Position du chunk
                "chunk_index": chunk_index,

                # Nombre de tokens
                "token_count": len(chunk_tokens)

            }

            chunks.append(chunk)

            chunk_index += 1

        if end >= len(all_tokens):

            break

        start += step

    return chunks, language, len(pages)


# ============================================================
# TRAITEMENT D'UN DOCUMENT
# ============================================================

def process_document(document, chunk_size, overlap):

    filename = get_filename(document)

    cleaned_path = resolve_cleaned_path(
        document
    )

    if cleaned_path is None:

        raise FileNotFoundError(
            f"Texte nettoyé introuvable pour : {filename}"
        )

    with open(
        cleaned_path,
        "r",
        encoding="utf-8"
    ) as file:

        text = file.read()

    if not text.strip():

        raise ValueError(
            "Le texte nettoyé est vide."
        )

    chunks, language, page_count = create_chunks(
        document=document,
        text=text,
        chunk_size=chunk_size,
        overlap=overlap
    )

    # Mise à jour du catalogue
    document["language"] = language

    document["category"] = get_category(
        document
    )

    document["chunking_status"] = (
        "completed" if chunks else "empty"
    )

    document["chunks_count"] = len(chunks)

    document["chunking_path"] = (
        "metadata/chunks/chunks.jsonl"
    )

    result = {

        "filename": filename,

        "language": language,

        "category": get_category(document),

        "topics": get_topics(document),

        "pages": page_count,

        "characters": len(text),

        "chunks": len(chunks),

        "tokens": sum(
            chunk["token_count"]
            for chunk in chunks
        )

    }

    return result, chunks


# ============================================================
# SAUVEGARDE DES CHUNKS
# ============================================================

def save_chunks(all_chunks):

    CHUNKS_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    # Attention :
    # Le mode "w" remplace entièrement l'ancien fichier.
    with open(
        CHUNKS_PATH,
        "w",
        encoding="utf-8"
    ) as file:

        for chunk in all_chunks:

            file.write(
                json.dumps(
                    chunk,
                    ensure_ascii=False
                ) + "\n"
            )


# ============================================================
# SAUVEGARDE DU RAPPORT
# ============================================================

def save_report(report):

    CHUNKS_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    with open(
        REPORT_PATH,
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            report,
            file,
            ensure_ascii=False,
            indent=4
        )


# ============================================================
# PROGRAMME PRINCIPAL
# ============================================================

def main():

    parser = argparse.ArgumentParser(
        description="Découpage des textes nettoyés AgriLink"
    )

    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Nombre maximum de documents à traiter."
    )

    parser.add_argument(
        "--chunk-size",
        type=int,
        default=DEFAULT_CHUNK_SIZE,
        help="Nombre maximum de tokens par chunk."
    )

    parser.add_argument(
        "--overlap",
        type=int,
        default=DEFAULT_OVERLAP,
        help="Nombre de tokens communs entre deux chunks."
    )

    args = parser.parse_args()

    if args.chunk_size <= 0:

        parser.error(
            "--chunk-size doit être supérieur à 0."
        )

    if args.overlap < 0 or args.overlap >= args.chunk_size:

        parser.error(
            "--overlap doit être positif et inférieur à --chunk-size."
        )

    if args.limit is not None and args.limit <= 0:

        parser.error(
            "--limit doit être supérieur à 0."
        )

    print_header()

    # Chargement du catalogue
    catalog, catalog_format = load_catalog()

    total_catalog_documents = len(catalog)

    # Sélection des documents avec texte nettoyé
    selected_documents = []

    documents_without_cleaned_text = []

    for document in catalog:

        if resolve_cleaned_path(document) is not None:

            selected_documents.append(document)

        else:

            documents_without_cleaned_text.append(
                get_filename(document)
            )

    # Application de la limite
    if args.limit is not None:

        selected_documents = selected_documents[
            :args.limit
        ]

    print(
        f"Documents dans le catalogue : "
        f"{total_catalog_documents}"
    )

    print(
        f"Documents sans texte nettoyé : "
        f"{len(documents_without_cleaned_text)}"
    )

    print(
        f"Documents sélectionnés : "
        f"{len(selected_documents)}"
    )

    print(
        f"Taille des chunks : {args.chunk_size} tokens"
    )

    print(
        f"Overlap : {args.overlap} tokens"
    )

    print()

    all_chunks = []

    document_results = []

    errors = []

    # Traitement des documents
    for index, document in enumerate(
        selected_documents,
        start=1
    ):

        filename = get_filename(document)

        print(
            f"[{index}/{len(selected_documents)}] {filename}"
        )

        try:

            result, chunks = process_document(
                document=document,
                chunk_size=args.chunk_size,
                overlap=args.overlap
            )

            all_chunks.extend(chunks)

            document_results.append(result)

            print(
                f"  -> Réussi | "
                f"{result['chunks']} chunks | "
                f"Catégorie : {result['category']} | "
                f"Langue : {result['language']} | "
                f"Pages : {result['pages']}"
            )

        except Exception as error:

            document["chunking_status"] = "error"

            errors.append({

                "filename": filename,

                "error": str(error)

            })

            print(
                f"  -> ERREUR : {error}"
            )

    # Sauvegarde des chunks
    save_chunks(all_chunks)

    # Sauvegarde du catalogue
    save_catalog(
        catalog,
        catalog_format
    )

    # ========================================================
    # STATISTIQUES
    # ========================================================

    language_counts = Counter(
        result["language"]
        for result in document_results
    )

    category_counts = Counter(
        result["category"]
        for result in document_results
    )

    topic_counts = Counter()

    for result in document_results:

        for topic in result["topics"]:

            topic_counts[topic] += 1

    total_tokens = sum(
        chunk["token_count"]
        for chunk in all_chunks
    )

    # ========================================================
    # RAPPORT FINAL
    # ========================================================

    report = {

        "project": "AgriLink",

        "generated_at": datetime.now(
            timezone.utc
        ).isoformat(),

        "configuration": {

            "chunk_size": args.chunk_size,

            "overlap": args.overlap,

            "tokenizer": "cl100k_base"

        },

        "statistics": {

            "documents_in_catalog": total_catalog_documents,

            "documents_without_cleaned_text": len(
                documents_without_cleaned_text
            ),

            "documents_selected": len(selected_documents),

            "documents_processed": len(document_results),

            "documents_with_errors": len(errors),

            "total_chunks": len(all_chunks),

            "total_tokens_in_chunks": total_tokens,

            "languages": dict(language_counts),

            "categories": dict(category_counts),

            "topics": dict(topic_counts)

        },

        "documents_without_cleaned_text": (
            documents_without_cleaned_text
        ),

        "documents": document_results,

        "errors": errors,

        "output_file": str(CHUNKS_PATH)

    }

    save_report(report)

    # ========================================================
    # AFFICHAGE FINAL
    # ========================================================

    print()

    print("=" * 65)

    print("CHUNKING TERMINÉ")

    print("=" * 65)

    print(
        f"Documents dans le catalogue : "
        f"{total_catalog_documents}"
    )

    print(
        f"Documents sans texte nettoyé : "
        f"{len(documents_without_cleaned_text)}"
    )

    print(
        f"Documents sélectionnés : "
        f"{len(selected_documents)}"
    )

    print(
        f"Documents traités : "
        f"{len(document_results)}"
    )

    print(
        f"Documents en erreur : "
        f"{len(errors)}"
    )

    print(
        f"Nombre total de chunks : "
        f"{len(all_chunks)}"
    )

    print(
        f"Nombre total de tokens : "
        f"{total_tokens}"
    )

    print()

    print("Répartition des langues :")

    for language, count in sorted(language_counts.items()):

        print(
            f"  - {language} : {count} documents"
        )

    print()

    print("Répartition des catégories :")

    for category, count in sorted(category_counts.items()):

        print(
            f"  - {category} : {count} documents"
        )

    print()

    print("Répartition des thèmes :")

    for topic, count in sorted(topic_counts.items()):

        print(
            f"  - {topic} : {count} documents"
        )

    print()

    print("Fichiers générés :")

    print(f"Chunks : {CHUNKS_PATH}")

    print(f"Rapport : {REPORT_PATH}")

    print(f"Catalogue : {CATALOG_PATH}")


# ============================================================
# EXECUTION
# ============================================================

if __name__ == "__main__":

    try:

        main()

    except Exception as error:

        print()

        print(
            f"ERREUR FATALE : {error}"
        )

        sys.exit(1)
