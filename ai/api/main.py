
"""
AgriLink - AI Service API

API FastAPI qui connecte les agents IA au frontend
et au backend Node.js.
"""

import sys
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# ============================================================
# CONFIGURATION DU PROJET
# ============================================================

PROJECT_ROOT = Path(__file__).resolve().parents[1]

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

load_dotenv(PROJECT_ROOT / ".env")


# ============================================================
# IMPORTS DU PROJET
# ============================================================

from rag.engine.rag_pipeline import AgrilinkRAGPipeline
from agents.orchestrator import AIOrchestrator
from agents.farm_context import FarmContext


# ============================================================
# INITIALISATION DES SERVICES
# ============================================================

@asynccontextmanager
async def lifespan(app: FastAPI):

    print("=" * 65)
    print("AGRILINK - INITIALISATION DU SERVICE IA")
    print("=" * 65)

    try:

        # 1. Initialisation du pipeline RAG
        pipeline = AgrilinkRAGPipeline(
            top_k=5,
            temperature=0.3,
            max_tokens=1500
        )

        # 2. Initialisation de l'Orchestrator
        orchestrator = AIOrchestrator(
            rag_pipeline=pipeline
        )

        # 3. Enregistrement des composants
        app.state.pipeline = pipeline
        app.state.orchestrator = orchestrator

        print("\nTous les composants IA sont initialisés.")
        print("Farmer Agent : prêt.")
        print("Expert Agent : prêt.")
        print("AI Orchestrator : prêt.")

    except Exception as error:

        print(f"Erreur initialisation du service IA : {error}")
        raise

    yield

    print("\nArrêt du service IA AgriLink.")


# ============================================================
# APPLICATION FASTAPI
# ============================================================

app = FastAPI(
    title="AgriLink AI API",
    description=(
        "API d'intelligence artificielle agricole "
        "avec Farmer Agent, Expert Agent, "
        "AI Orchestrator et RAG Gemini."
    ),
    version="2.1.0",
    lifespan=lifespan
)


# ============================================================
# CONFIGURATION CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# SCHEMA DE REQUETE
# ============================================================

class ChatRequest(BaseModel):

    question: str = Field(
        ...,
        min_length=3,
        max_length=4000,
        description="Question agricole de l'utilisateur."
    )

    role: Literal["farmer", "expert"] = Field(
        ...,
        description="Profil de l'utilisateur."
    )

    category: Optional[str] = Field(
        default=None,
        description="Catégorie agricole facultative."
    )

    language: Optional[str] = Field(
        default=None,
        description="Langue de la réponse : fr, en, ar..."
    )

    farm_context: Optional[FarmContext] = Field(
        default=None,
        description="Contexte de l'exploitation agricole."
    )


# ============================================================
# ROUTE D'ACCUEIL
# ============================================================

@app.get("/")
def root():

    return {
        "success": True,
        "message": "Bienvenue sur AgriLink AI API",
        "version": "2.1.0",
        "agents": [
            "farmer",
            "expert"
        ]
    }


# ============================================================
# VERIFICATION DU SERVICE
# ============================================================

@app.get("/health")
def health_check():

    pipeline = getattr(app.state, "pipeline", None)
    orchestrator = getattr(app.state, "orchestrator", None)

    if pipeline is None or orchestrator is None:

        raise HTTPException(
            status_code=503,
            detail="Le service IA n'est pas complètement initialisé."
        )

    return {
        "success": True,
        "service": "AgriLink AI",
        "status": "ready",
        "model": pipeline.model,
        "rag": "operational",
        "orchestrator": "operational",
        "farm_context": "supported",
        "agents": {
            "farmer": "ready",
            "expert": "ready"
        }
    }


# ============================================================
# CHAT AGRICOLE
# ============================================================

@app.post("/api/ai/chat")
def chat(request: ChatRequest):

    orchestrator = getattr(
        app.state,
        "orchestrator",
        None
    )

    if orchestrator is None:

        raise HTTPException(
            status_code=503,
            detail="Le service IA n'est pas disponible."
        )

    try:

        print("\nNouvelle requête AgriLink")
        print(f"Rôle utilisateur : {request.role}")
        print(f"Question : {request.question}")

        print(
            "Contexte agricole : "
            + (
                "Fourni"
                if request.farm_context is not None
                else "Non fourni"
            )
        )

        # Transmission de la demande à l'Orchestrator
        result = orchestrator.process(
            question=request.question,
            role=request.role,
            category=request.category,
            language=request.language,
            farm_context=request.farm_context
        )

        if not result.get("success"):

            raise HTTPException(
                status_code=500,
                detail="La génération de la réponse a échoué."
            )

        return result

    except HTTPException:
        raise

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:

        print(f"Erreur traitement IA : {error}")

        raise HTTPException(
            status_code=500,
            detail="Une erreur est survenue pendant le traitement IA."
        )


# ============================================================
# EXECUTION DIRECTE
# ============================================================

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        "api.main:app",
        host="127.0.0.1",
        port=8000,
        reload=False
    )
