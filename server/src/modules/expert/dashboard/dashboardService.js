import Consultation from "../../../models/Consultation.js";
import Problem from "../../../models/Problem.js";
import Recommendation from "../../../models/Recommendation.js";

export async function getExpertDashboard(expertId) {
  const [
    pendingRequests,
    activeConsultations,
    problemsToAnalyze,
    recommendationsCreated,
    helpedFarmers
  ] = await Promise.all([
    Consultation.countDocuments({ expertId, status: "pending" }),
    Consultation.countDocuments({ expertId, status: "accepted" }),
    Problem.countDocuments({ assignedExpertId: expertId, status: { $ne: "resolved" } }),
    Recommendation.countDocuments({ expertId }),
    Consultation.distinct("farmerId", { expertId, status: { $in: ["accepted", "completed"] } })
  ]);
  return {
    pendingRequests,
    activeConsultations,
    problemsToAnalyze,
    recommendationsCreated,
    helpedFarmers: helpedFarmers.length
  };
}
