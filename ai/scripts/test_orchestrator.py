
from rag.engine.rag_pipeline import AgrilinkRAGPipeline
from agents.orchestrator import AIOrchestrator
from agents.farm_context import FarmContext


def main():
    print("=" * 65)
    print("AGRILINK - TEST AI ORCHESTRATOR")
    print("=" * 65)

    # 1. Initialisation du pipeline et de l'orchestrateur
    pipeline = AgrilinkRAGPipeline(
        top_k=5,
        temperature=0.3,
        max_tokens=4096
    )

    orchestrator = AIOrchestrator(pipeline)

    # 2. Création du contexte agricole
    farm_context = FarmContext(
        location="Sousse, Tunisie",
        crop="Tomate",
        variety="Rio Grande",
        area=2.0,
        area_unit="ha",
        soil_type="Argileux",
        soil_ph=7.5,
        irrigation_method="Goutte-à-goutte",
        growth_stage="Floraison",
        symptoms="Jaunissement des feuilles inférieures"
    )

    # 3. Question du cultivateur
    question = (
        "Pourquoi mes feuilles de tomates jaunissent-elles "
        "pendant la floraison et que dois-je faire ?"
    )

    # 4. Traitement par l'orchestrateur
    print("\nTEST : ROUTAGE VERS FARMER AGENT")

    result = orchestrator.process(
        question=question,
        role="farmer",
        farm_context=farm_context
    )

    # 5. Vérification des résultats
    print("\n" + "=" * 65)
    print("VÉRIFICATION DES RÉSULTATS")
    print("=" * 65)

    print("Succès :", result["success"])
    print("Agent :", result["agent"])
    print("Agent sélectionné :", result["selected_agent"])
    print("Orchestrateur :", result["orchestrator"])
    print("Contexte agricole utilisé :", result["farm_context_used"])

    assert result["success"] is True
    assert result["agent"] == "Farmer Agent"
    assert result["selected_agent"] == "Farmer Agent"
    assert result["orchestrator"] == "AI Orchestrator"
    assert result["farm_context_used"] is True

    print("\nRéponse de l'agent :")
    print(result["answer"])

    print("\n" + "=" * 65)
    print("TEST ORCHESTRATOR + FARMER AGENT RÉUSSI !")
    print("=" * 65)


    # ========================================================
    # TEST DE ROUTAGE VERS EXPERT AGENT
    # ========================================================

    print("\n\nTEST : ROUTAGE VERS EXPERT AGENT")

    expert_question = (
        "Réalisez une analyse agronomique des causes possibles "
        "du jaunissement des feuilles inférieures de la tomate "
        "Rio Grande pendant la floraison. Proposez un diagnostic "
        "différentiel et un protocole de vérification."
    )

    expert_result = orchestrator.process(
        question=expert_question,
        role="expert",
        farm_context=farm_context
    )

    print("\n" + "=" * 65)
    print("VÉRIFICATION DU ROUTAGE EXPERT")
    print("=" * 65)

    print("Succès :", expert_result["success"])
    print("Agent :", expert_result["agent"])
    print("Agent sélectionné :", expert_result["selected_agent"])
    print("Contexte agricole utilisé :", expert_result["farm_context_used"])

    assert expert_result["success"] is True
    assert expert_result["agent"] == "Expert Agent"
    assert expert_result["selected_agent"] == "Expert Agent"
    assert expert_result["farm_context_used"] is True

    print("\nExtrait de la réponse :")
    print(expert_result["answer"][:1200])

    print("\nTEST ORCHESTRATOR + EXPERT AGENT RÉUSSI !")



if __name__ == "__main__":
    main()
