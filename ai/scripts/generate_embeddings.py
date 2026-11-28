
import argparse
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

import chromadb
from sentence_transformers import SentenceTransformer
from tqdm import tqdm


# ============================================================
# CONFIGURATION
# ============================================================

PROJECT_ROOT = Path(__file__).resolve().parent.parent

CHUNKS_FILE = (
    PROJECT_ROOT
    / "rag"
    / "documents"
    / "agricultural_knowledge_base"
    / "metadata"
    / "chunks"
    / "chunks.jsonl"
)

CHROMA_DIR = PROJECT_ROOT / "rag" / "vector_db" / "chroma"

MODEL_NAME = (
    "sentence-transformers/"
    "paraphrase-multilingual-MiniLM-L12-v2"
)

COLLECTION_NAME = "agrilink_agricultural_knowledge"

DEFAULT_BATCH_SIZE = 64


# ============================================================
# EXTRACTION DU TEXTE
# ============================================================

def get_chunk_text(chunk: dict) -> str:
    possible_fields = [
        "text",
        "chunk_text",
        "content",
        "page_content",
    ]

    for field in possible_fields:
        value = chunk.get(field)

        if isinstance(value, str) and value.strip():
            return value.strip()

    return ""


# ============================================================
# IDENTIFIANT UNIQUE
# ============================================================

def get_chunk_id(chunk: dict, text: str, index: int) -> str:

    for field in ["chunk_id", "id"]:
        value = chunk.get(field)

        if value is not None and str(value).strip():
            return str(value)

    filename = (
        chunk.get("document")
        or chunk.get("filename")
        or chunk.get("document_filename")
        or chunk.get("source")
        or "unknown_document"
    )

    chunk_index = chunk.get("chunk_index", index)

    raw_id = f"{filename}_{chunk_index}_{text}"

    return hashlib.sha1(
        raw_id.encode("utf-8")
    ).hexdigest()


# ============================================================
# NETTOYAGE DES METADONNEES
# ============================================================

def clean_metadata_value(value: Any):

    if value is None:
        return None

    if isinstance(value, bool):
        return value

    if isinstance(value, (int, float)):
        return value

    if isinstance(value, str):
        return value[:10000]

    if isinstance(value, (list, dict)):
        return json.dumps(
            value,
            ensure_ascii=False
        )

    return str(value)


def prepare_metadata(chunk: dict, index: int) -> dict:
    """
    Conserve les métadonnées documentaires et agricoles.
    ChromaDB reçoit des valeurs simples ou des chaînes JSON.
    """

    excluded_fields = {
        "text",
        "chunk_text",
        "content",
        "page_content",
        "embedding",
    }

    metadata = {}

    for key, value in chunk.items():

        if key in excluded_fields:
            continue

        cleaned_value = clean_metadata_value(value)

        if cleaned_value is not None:
            metadata[str(key)] = cleaned_value

    # Le champ document est prioritaire.
    filename = (
        chunk.get("document")
        or chunk.get("filename")
        or chunk.get("document_filename")
        or chunk.get("source")
        or "unknown_document"
    )

    # Conserver le champ original document.
    metadata["document"] = str(filename)

    # Ajouter un champ standardisé pour faciliter l'affichage.
    metadata["filename"] = str(filename)

    if "chunk_index" not in metadata:
        metadata["chunk_index"] = index

    return metadata


# ============================================================
# LECTURE DES CHUNKS
# ============================================================

def load_chunks(limit=None):

    if not CHUNKS_FILE.exists():
        print(f"ERREUR : fichier introuvable : {CHUNKS_FILE}")
        sys.exit(1)

    chunks = []
    skipped = 0

    print("\nLecture de chunks.jsonl...")

    with open(CHUNKS_FILE, "r", encoding="utf-8") as file:

        for line_number, line in enumerate(file, start=1):

            if not line.strip():
                continue

            try:
                chunk = json.loads(line)

                if not isinstance(chunk, dict):
                    skipped += 1
                    continue

                text = get_chunk_text(chunk)

                if not text:
                    skipped += 1
                    continue

                chunks.append({
                    "id": get_chunk_id(
                        chunk,
                        text,
                        line_number
                    ),
                    "text": text,
                    "metadata": prepare_metadata(
                        chunk,
                        line_number
                    )
                })

                if limit is not None and len(chunks) >= limit:
                    break

            except json.JSONDecodeError as error:
                print(
                    f"Ligne {line_number} ignorée : {error}"
                )
                skipped += 1

    print(f"Chunks chargés : {len(chunks)}")
    print(f"Chunks ignorés : {skipped}")

    return chunks


# ============================================================
# CHARGEMENT DU MODELE
# ============================================================

def load_embedding_model():

    print("\n" + "=" * 65)
    print("CHARGEMENT DU MODELE MULTILINGUE")
    print("=" * 65)

    print(f"Modèle : {MODEL_NAME}")

    model = SentenceTransformer(
        MODEL_NAME,
        device=None
    )

    print("Modèle chargé avec succès.")
    print(
        f"Dimension des embeddings : "
        f"{model.get_embedding_dimension()}"
    )

    return model


# ============================================================
# INITIALISATION DE CHROMADB
# ============================================================

def initialize_chroma(reset=False):

    CHROMA_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    client = chromadb.PersistentClient(
        path=str(CHROMA_DIR)
    )

    if reset:

        print("\nSuppression de l'ancienne collection...")

        try:
            client.delete_collection(
                name=COLLECTION_NAME
            )

            print("Ancienne collection supprimée.")

        except Exception:
            print("Aucune ancienne collection à supprimer.")

    collection = client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={
            "description": (
                "Base de connaissances agricoles AgriLink"
            ),
            "hnsw:space": "cosine"
        }
    )

    return client, collection


# ============================================================
# GENERATION ET ENREGISTREMENT
# ============================================================

def generate_embeddings(
    chunks,
    model,
    collection,
    batch_size=DEFAULT_BATCH_SIZE
):

    total = len(chunks)

    if total == 0:
        print("Aucun chunk à traiter.")
        return

    print("\n" + "=" * 65)
    print("GENERATION DES EMBEDDINGS")
    print("=" * 65)

    print(f"Nombre de chunks : {total}")
    print(f"Taille des lots : {batch_size}")

    for start in tqdm(
        range(0, total, batch_size),
        desc="Génération des embeddings"
    ):

        batch = chunks[start:start + batch_size]

        texts = [item["text"] for item in batch]
        ids = [item["id"] for item in batch]
        metadatas = [item["metadata"] for item in batch]

        embeddings = model.encode(
            texts,
            batch_size=batch_size,
            show_progress_bar=False,
            convert_to_numpy=True,
            normalize_embeddings=True
        )

        collection.upsert(
            ids=ids,
            embeddings=embeddings.tolist(),
            documents=texts,
            metadatas=metadatas
        )

    print("\nEnregistrement terminé.")


# ============================================================
# FONCTION PRINCIPALE
# ============================================================

def main():

    parser = argparse.ArgumentParser(
        description="Génération des embeddings AgriLink"
    )

    parser.add_argument(
        "--batch-size",
        type=int,
        default=DEFAULT_BATCH_SIZE
    )

    parser.add_argument(
        "--limit",
        type=int,
        default=None
    )

    parser.add_argument(
        "--reset",
        action="store_true",
        help="Supprimer l'ancienne collection avant reconstruction."
    )

    args = parser.parse_args()

    if args.batch_size <= 0:
        parser.error("--batch-size doit être supérieur à 0.")

    if args.limit is not None and args.limit <= 0:
        parser.error("--limit doit être supérieur à 0.")

    # Protection : ne jamais supprimer toute la base
    # pour reconstruire seulement quelques chunks.
    if args.reset and args.limit is not None:
        parser.error(
            "--reset ne peut pas être utilisé avec --limit. "
            "Retire --limit pour reconstruire toute la base."
        )

    print("=" * 65)
    print("AGRILINK - GENERATION DES EMBEDDINGS")
    print("=" * 65)

    print(f"Fichier source : {CHUNKS_FILE}")
    print(f"Base vectorielle : {CHROMA_DIR}")

    # 1. Charger les chunks
    chunks = load_chunks(limit=args.limit)

    if not chunks:
        print("Aucun chunk valide. Arrêt.")
        return

    # 2. Charger le modèle
    model = load_embedding_model()

    # 3. Initialiser ChromaDB
    client, collection = initialize_chroma(
        reset=args.reset
    )

    # 4. Générer et enregistrer
    generate_embeddings(
        chunks=chunks,
        model=model,
        collection=collection,
        batch_size=args.batch_size
    )

    # 5. Résultat final
    print("\n" + "=" * 65)
    print("GENERATION TERMINEE")
    print("=" * 65)

    print(f"Chunks traités : {len(chunks)}")
    print(f"Vecteurs dans la collection : {collection.count()}")
    print(f"Collection : {COLLECTION_NAME}")
    print(f"Base persistante : {CHROMA_DIR}")

    print("\nProchaine étape : tester le Retriever.")


if __name__ == "__main__":
    main()
