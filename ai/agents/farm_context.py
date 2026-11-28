
from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, Field


class FarmContext(BaseModel):
    """
    Informations contextuelles sur une exploitation agricole.

    Ces données seront transmises par le backend Node.js
    aux agents IA pour personnaliser leurs réponses.
    """

    # Localisation et culture
    location: Optional[str] = Field(
        default=None,
        max_length=150,
        description="Localisation géographique de l'exploitation"
    )

    crop: Optional[str] = Field(
        default=None,
        max_length=100,
        description="Culture agricole principale"
    )

    variety: Optional[str] = Field(
        default=None,
        max_length=100,
        description="Variété cultivée"
    )

    # Informations sur la parcelle
    area: Optional[float] = Field(
        default=None,
        gt=0,
        description="Superficie de la parcelle"
    )

    area_unit: Literal["ha", "m2", "acre"] = Field(
        default="ha",
        description="Unité de mesure de la superficie"
    )

    soil_type: Optional[str] = Field(
        default=None,
        max_length=100,
        description="Type de sol"
    )

    soil_ph: Optional[float] = Field(
        default=None,
        ge=0,
        le=14,
        description="pH du sol"
    )

    # Gestion agricole
    irrigation_method: Optional[str] = Field(
        default=None,
        max_length=100,
        description="Méthode d'irrigation utilisée"
    )

    planting_date: Optional[date] = Field(
        default=None,
        description="Date de plantation"
    )

    growth_stage: Optional[str] = Field(
        default=None,
        max_length=100,
        description="Stade de développement de la culture"
    )

    # Problèmes et observations
    symptoms: Optional[str] = Field(
        default=None,
        max_length=2000,
        description="Symptômes ou problèmes observés"
    )

    recent_treatments: Optional[str] = Field(
        default=None,
        max_length=2000,
        description="Traitements agricoles récents"
    )

    notes: Optional[str] = Field(
        default=None,
        max_length=2000,
        description="Informations complémentaires"
    )
