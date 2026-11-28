
"""
AgriLink - Semantic Retriever

Recherche sémantique multilingue dans ChromaDB.
Retourne les passages, les métadonnées et les sources.
"""

from pathlib import Path
from typing import Optional

import chromadb
from sentence_transformers import SentenceTransformer


# ============================================================
# CONFIGURATION
# ============================================================

PROJECT_ROOT = Path(__file__).resolve().parents[2]

CHROMA_DIR = PROJECT_ROOT / "rag" / "vector_db" / "chroma"

MODEL_NAME = (
    "sentence-transformers/"
    "paraphrase-multilingual-MiniLM-L12-v2"
)

COLLECTION_NAME = "agrilink_agricultural_knowledge"


# ============================================================
# CLASSE PRINCIPALE
# ============================================================

class AgrilinkRetriever:

    def __init__(
        self,
        model_name: str = MODEL_NAME,
        chroma_dir: Path = CHROMA_DIR,
        collection_name: str = COLLECTION_NAME,
    ):

        self.model_name = model_name
        self.chroma_dir = Path(chroma_dir)
        self.collection_name = collection_name

        self.model = None
        self.client = None
        self.collection = None

        self._initialize_model()
        self._initialize_database()

    # ========================================================
    # MODELE D'EMBEDDINGS
    # ========================================================

    def _initialize_model(self):

        print("Chargement du modèle d'embeddings...")

        self.model = SentenceTransformer(
            self.model_name,
            device=None
        )

        print("Modèle chargé.")

        print(
            "Dimension :",
            self.model.get_embedding_dimension()
        )

    # ========================================================
    # CONNEXION CHROMADB
    # ========================================================

    def _initialize_database(self):

        if not self.chroma_dir.exists():
            raise FileNotFoundError(
                f"Base ChromaDB introuvable : {self.chroma_dir}"
            )

        print("Connexion à ChromaDB...")

        self.client = chromadb.PersistentClient(
            path=str(self.chroma_dir)
        )

        try:
            self.collection = self.client.get_collection(
                name=self.collection_name
            )

        except Exception as error:
            raise RuntimeError(
                f"Collection '{self.collection_name}' introuvable. "
                "Lance d'abord generate_embeddings.py."
            ) from error

        count = self.collection.count()

        if count == 0:
            raise RuntimeError(
                "La collection ChromaDB est vide."
            )

        print("Connexion réussie.")
        print(f"Collection : {self.collection_name}")
        print(f"Nombre de vecteurs : {count}")

    # ========================================================
    # ENCODAGE DE LA QUESTION
    # ========================================================

    def encode_query(self, question: str):

        if not isinstance(question, str) or not question.strip():
            raise ValueError("La question ne peut pas être vide.")

        embedding = self.model.encode(
            question.strip(),
            convert_to_numpy=True,
            normalize_embeddings=True
        )

        return embedding.tolist()

    # ========================================================
    # RECHERCHE SEMANTIQUE
    # ========================================================

    def search(
        self,
        question: str,
        top_k: int = 5,
        language: Optional[str] = None,
        category: Optional[str] = None,
        where: Optional[dict] = None,
    ):

        if not isinstance(question, str) or not question.strip():
            raise ValueError("La question ne peut pas être vide.")

        if (
            not isinstance(top_k, int)
            or isinstance(top_k, bool)
            or top_k <= 0
        ):
            raise ValueError(
                "top_k doit être un entier strictement positif."
            )

        collection_count = self.collection.count()

        if collection_count == 0:
            return []

        top_k = min(top_k, collection_count)

        # Construction des filtres
        filters = {}

        if language:
            filters["language"] = language

        if category:
            filters["category"] = category

        if where is not None:

            if not isinstance(where, dict):
                raise ValueError(
                    "where doit être un dictionnaire."
                )

            for key, value in where.items():

                if key in filters:
                    raise ValueError(
                        f"Filtre défini deux fois : {key}"
                    )

                filters[key] = value

        if len(filters) > 1:

            chroma_filter = {
                "$and": [
                    {key: value}
                    for key, value in filters.items()
                ]
            }

        elif len(filters) == 1:

            key, value = next(iter(filters.items()))
            chroma_filter = {key: value}

        else:
            chroma_filter = None

        # Embedding de la question
        query_embedding = self.encode_query(question)

        # Requête ChromaDB
        query_args = {
            "query_embeddings": [query_embedding],
            "n_results": top_k,
            "include": [
                "documents",
                "metadatas",
                "distances"
            ]
        }

        if chroma_filter is not None:
            query_args["where"] = chroma_filter

        results = self.collection.query(**query_args)

        ids = results["ids"][0]
        documents = results["documents"][0]
        metadatas = results["metadatas"][0]
        distances = results["distances"][0]

        formatted_results = []

        for rank, (
            chunk_id,
            document_text,
            metadata,
            distance
        ) in enumerate(
            zip(ids, documents, metadatas, distances),
            start=1
        ):

            metadata = metadata or {}

            distance = float(distance)
            similarity = 1.0 - distance

            formatted_results.append({
                "rank": rank,
                "chunk_id": chunk_id,
                "text": document_text,
                "metadata": metadata,
                "source": {
                    "document": (
                        metadata.get("document")
                        or metadata.get("filename")
                        or "Non disponible"
                    ),
                    "page_start": metadata.get("page_start"),
                    "page_end": metadata.get("page_end"),
                    "language": metadata.get("language"),
                    "category": metadata.get("category"),
                },
                "distance": distance,
                "similarity": similarity
            })

        return formatted_results

    # ========================================================
    # AFFICHAGE DES RESULTATS
    # ========================================================

    @staticmethod
    def display_results(results):

        if not results:
            print("\nAucun résultat trouvé.")
            return

        print("\n" + "=" * 75)
        print("RESULTATS DE LA RECHERCHE SEMANTIQUE")
        print("=" * 75)

        for result in results:

            metadata = result["metadata"]
            source = result["source"]

            print(f"\nRésultat n° {result['rank']}")
            print("-" * 75)

            print(f"ID : {result['chunk_id']}")

            print(
                f"Document : {source['document']}"
            )

            print(
                f"Langue : "
                f"{source['language'] or 'Non disponible'}"
            )

            print(
                f"Catégorie : "
                f"{source['category'] or 'Non disponible'}"
            )

            page_start = source["page_start"]
            page_end = source["page_end"]

            if page_start is not None and page_end is not None:

                if page_start == page_end:
                    pages = str(page_start)
                else:
                    pages = f"{page_start} à {page_end}"

            elif page_start is not None:
                pages = str(page_start)

            elif page_end is not None:
                pages = str(page_end)

            else:
                pages = "Non disponible"

            print(f"Pages : {pages}")

            print(
                f"Distance : {result['distance']:.4f}"
            )

            print(
                f"Similarité : {result['similarity']:.4f}"
            )

            print("\nExtrait :")

            text = result["text"]
            max_length = 1000

            if len(text) > max_length:
                text = text[:max_length] + "..."

            print(text)

            # Quelques métadonnées agricoles supplémentaires
            for field in [
                "crops",
                "diseases",
                "pests",
                "agricultural_practices"
            ]:

                if field in metadata:
                    print(
                        f"{field} : {metadata[field]}"
                    )

        print("\n" + "=" * 75)
        print(f"Nombre de résultats : {len(results)}")
        print("=" * 75)


# ============================================================
# TEST DIRECT DU MODULE
# ============================================================

if __name__ == "__main__":

    retriever = AgrilinkRetriever()

    question = (
        "Comment améliorer la fertilité du sol "
        "pour augmenter le rendement agricole ?"
    )

    results = retriever.search(
        question=question,
        top_k=5
    )

    retriever.display_results(results)
