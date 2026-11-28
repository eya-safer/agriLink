
import json
import re
import unicodedata
import argparse
import os

from pathlib import Path
from datetime import datetime, timezone


# ============================================================
# 1. CONFIGURATION
# ============================================================

PROJECT_ROOT = Path(__file__).resolve().parent.parent

METADATA_DIR = (
    PROJECT_ROOT
    / "rag"
    / "documents"
    / "agricultural_knowledge_base"
    / "metadata"
)

EXTRACTED_TEXT_DIR = METADATA_DIR / "extracted_text"
CLEANED_TEXT_DIR = METADATA_DIR / "cleaned_text"

CATALOG_PATH = METADATA_DIR / "catalog.json"

REPORT_DIR = METADATA_DIR / "reports"
REPORT_PATH = REPORT_DIR / "cleaning_report.json"

CLEANED_TEXT_DIR.mkdir(parents=True, exist_ok=True)
REPORT_DIR.mkdir(parents=True, exist_ok=True)


# ============================================================
# 2. UTILITAIRES
# ============================================================

def now_iso():
    return datetime.now(timezone.utc).isoformat()


def load_catalog():
    if not CATALOG_PATH.exists():
        raise FileNotFoundError(
            f"Catalogue introuvable : {CATALOG_PATH}"
        )

    with open(CATALOG_PATH, "r", encoding="utf-8") as file:
        catalog = json.load(file)

    if not isinstance(catalog, list):
        raise ValueError(
            "Le contenu de catalog.json doit être une liste."
        )

    return catalog


def save_json_atomic(path, data):
    temporary_path = path.with_suffix(".tmp")

    with open(temporary_path, "w", encoding="utf-8") as file:
        json.dump(
            data,
            file,
            ensure_ascii=False,
            indent=4
        )

    os.replace(temporary_path, path)


def resolve_catalog_path(relative_path):
    """
    Résout un chemin enregistré dans catalog.json.
    Refuse les chemins situés hors du projet.
    """

    if not relative_path:
        return None

    path = (PROJECT_ROOT / relative_path).resolve()

    try:
        path.relative_to(PROJECT_ROOT.resolve())
    except ValueError:
        raise ValueError(
            f"Chemin situé hors du projet : {relative_path}"
        )

    return path


# ============================================================
# 3. NETTOYAGE D'UNE PAGE
# ============================================================

def clean_page_text(text):
    """
    Nettoie une page sans supprimer son contenu.
    """

    if not text:
        return ""

    # Normalisation Unicode : accents et caractères équivalents.
    text = unicodedata.normalize("NFC", text)

    # Uniformiser les retours à la ligne.
    text = text.replace("\r\n", "\n")
    text = text.replace("\r", "\n")
    text = text.replace("\x0c", "\n")

    # Supprimer les caractères de contrôle,
    # sauf les retours à la ligne et tabulations.
    text = "".join(
        char
        for char in text
        if char in ("\n", "\t")
        or unicodedata.category(char) != "Cc"
    )

    # Uniformiser les espaces insécables.
    text = text.replace("\u00a0", " ")
    text = text.replace("\u202f", " ")

    # Supprimer les espaces en fin de ligne.
    lines = [
        line.rstrip()
        for line in text.split("\n")
    ]

    text = "\n".join(lines)

    # Réduire les espaces et tabulations multiples.
    text = re.sub(r"[ \t]{2,}", " ", text)

    # Limiter les lignes vides successives.
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()


# ============================================================
# 4. NETTOYAGE DU DOCUMENT COMPLET
# ============================================================

PAGE_MARKER = re.compile(
    r"(?m)^\s*---\s*PAGE\s+(\d+)\s*---\s*$",
    re.IGNORECASE
)


def clean_document(text):
    """
    Nettoie chaque page séparément et conserve
    les marqueurs --- PAGE N ---.
    """

    text = unicodedata.normalize("NFC", text)

    matches = list(PAGE_MARKER.finditer(text))

    # Cas où aucun marqueur de page n'existe.
    if not matches:
        cleaned = clean_page_text(text)

        return cleaned, {
            "page_markers_found": 0,
            "pages_cleaned": 0,
            "page_numbers": [],
            "format": "without_page_markers"
        }

    cleaned_parts = []
    page_numbers = []

    # Conserver le texte éventuellement présent avant la première page.
    prefix = text[:matches[0].start()].strip()

    if prefix:
        cleaned_prefix = clean_page_text(prefix)

        if cleaned_prefix:
            cleaned_parts.append(cleaned_prefix)

    for index, match in enumerate(matches):

        page_number = int(match.group(1))
        page_numbers.append(page_number)

        start = match.end()

        if index + 1 < len(matches):
            end = matches[index + 1].start()
        else:
            end = len(text)

        page_content = text[start:end]

        cleaned_page = clean_page_text(page_content)

        cleaned_parts.append(
            f"--- PAGE {page_number} ---\n{cleaned_page}"
        )

    cleaned_text = "\n\n".join(cleaned_parts).strip()

    return cleaned_text, {
        "page_markers_found": len(matches),
        "pages_cleaned": len(matches),
        "page_numbers": page_numbers,
        "format": "with_page_markers"
    }


# ============================================================
# 5. TRAITEMENT D'UN DOCUMENT
# ============================================================

def process_document(entry):

    filename = entry.get("filename", "document inconnu")

    extracted_relative_path = entry.get(
        "extracted_text_path"
    )

    if extracted_relative_path:
        input_path = resolve_catalog_path(
            extracted_relative_path
        )
    else:
        # Compatibilité avec les anciennes entrées du catalogue.
        input_path = (
            EXTRACTED_TEXT_DIR
            / (Path(filename).stem + ".txt")
        )

    if input_path is None or not input_path.exists():
        raise FileNotFoundError(
            f"Texte extrait introuvable pour {filename}"
        )

    # Lire le texte original.
    with open(
        input_path,
        "r",
        encoding="utf-8-sig",
        errors="replace"
    ) as file:
        original_text = file.read()

    if not original_text.strip():
        raise ValueError("Le fichier texte est vide.")

    # Nettoyage.
    cleaned_text, page_info = clean_document(original_text)

    if not cleaned_text.strip():
        raise ValueError("Le texte est vide après nettoyage.")

    # Enregistrer dans le nouveau dossier.
    output_filename = Path(filename).stem + ".txt"
    output_path = CLEANED_TEXT_DIR / output_filename

    with open(
        output_path,
        "w",
        encoding="utf-8"
    ) as file:
        file.write(cleaned_text)

    original_length = len(original_text)
    cleaned_length = len(cleaned_text)

    statistics = {
        "filename": filename,
        "input_path": str(
            input_path.relative_to(PROJECT_ROOT)
        ),
        "output_path": str(
            output_path.relative_to(PROJECT_ROOT)
        ),
        "original_characters": original_length,
        "cleaned_characters": cleaned_length,
        "characters_removed": original_length - cleaned_length,
        "page_markers_found": page_info["page_markers_found"],
        "pages_cleaned": page_info["pages_cleaned"],
        "page_numbers": page_info["page_numbers"],
        "format": page_info["format"],
        "status": "success"
    }

    # Ajouter les informations au catalogue.
    entry["cleaned_text_path"] = str(
        output_path.relative_to(PROJECT_ROOT)
    )

    entry["cleaning_status"] = "success"

    entry["cleaning_statistics"] = {
        "original_characters": original_length,
        "cleaned_characters": cleaned_length,
        "pages_cleaned": page_info["pages_cleaned"],
        "page_markers_found": page_info["page_markers_found"]
    }

    return statistics


# ============================================================
# 6. STATISTIQUES ET RAPPORT
# ============================================================

def display_statistics(report):

    print("\n" + "=" * 65)
    print("NETTOYAGE DES TEXTES TERMINÉ")
    print("=" * 65)

    print(
        f"Documents traités : {report['processed_documents']}"
    )

    print(
        f"Documents en erreur : {report['error_documents']}"
    )

    print(
        f"Documents avec marqueurs de pages : "
        f"{report['documents_with_page_markers']}"
    )

    print(
        f"Documents sans marqueurs de pages : "
        f"{report['documents_without_page_markers']}"
    )

    print(
        f"Caractères avant nettoyage : "
        f"{report['total_original_characters']}"
    )

    print(
        f"Caractères après nettoyage : "
        f"{report['total_cleaned_characters']}"
    )

    print("\nDossier des textes nettoyés :")
    print(CLEANED_TEXT_DIR)

    print("\nRapport :")
    print(REPORT_PATH)

    print("\nCatalogue :")
    print(CATALOG_PATH)


# ============================================================
# 7. PROGRAMME PRINCIPAL
# ============================================================

def main():

    parser = argparse.ArgumentParser(
        description="Nettoyage des textes extraits pour AgriLink"
    )

    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Nombre maximum de documents à traiter."
    )

    parser.add_argument(
        "--force",
        action="store_true",
        help="Recréer les textes nettoyés même s'ils existent."
    )

    args = parser.parse_args()

    print("=" * 65)
    print("AGRILINK - NETTOYAGE DES TEXTES EXTRAITS")
    print("=" * 65)

    catalog = load_catalog()

    if args.limit is not None:
        if args.limit < 1:
            raise ValueError("--limit doit être supérieur à zéro.")

        entries = catalog[:args.limit]
    else:
        entries = catalog

    print(f"Documents sélectionnés : {len(entries)}")

    report = {
        "generated_at": now_iso(),
        "total_documents_selected": len(entries),
        "processed_documents": 0,
        "skipped_documents": 0,
        "error_documents": 0,
        "documents_with_page_markers": 0,
        "documents_without_page_markers": 0,
        "total_original_characters": 0,
        "total_cleaned_characters": 0,
        "documents": [],
        "errors": []
    }

    for index, entry in enumerate(entries, start=1):

        filename = entry.get(
            "filename",
            f"document_{index}"
        )

        print(
            f"\n[{index}/{len(entries)}] {filename}"
        )

        try:

            output_relative_path = entry.get(
                "cleaned_text_path"
            )

            output_exists = False

            if output_relative_path:
                existing_path = resolve_catalog_path(
                    output_relative_path
                )
                output_exists = (
                    existing_path is not None
                    and existing_path.exists()
                )

            if output_exists and not args.force:
                print("  -> Déjà nettoyé. Ignoré.")
                report["skipped_documents"] += 1
                continue

            statistics = process_document(entry)

            report["documents"].append(statistics)
            report["processed_documents"] += 1

            report["total_original_characters"] += (
                statistics["original_characters"]
            )

            report["total_cleaned_characters"] += (
                statistics["cleaned_characters"]
            )

            if statistics["page_markers_found"] > 0:
                report["documents_with_page_markers"] += 1
            else:
                report["documents_without_page_markers"] += 1

            print(
                f"  -> Nettoyage réussi | "
                f"{statistics['cleaned_characters']} caractères"
            )

            print(
                f"  -> Pages repérées : "
                f"{statistics['pages_cleaned']}"
            )

        except Exception as error:

            print(f"  -> ERREUR : {error}")

            entry["cleaning_status"] = "error"

            report["error_documents"] += 1

            report["errors"].append({
                "filename": filename,
                "error": str(error)
            })

    # Enregistrer le catalogue avec les nouveaux chemins.
    save_json_atomic(CATALOG_PATH, catalog)

    # Enregistrer le rapport.
    save_json_atomic(REPORT_PATH, report)

    display_statistics(report)


if __name__ == "__main__":
    main()
