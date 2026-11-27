import Crop from "../../../models/Crop.js";
import Problem from "../../../models/Problem.js";
import Consultation from "../../../models/Consultation.js";
import Recommendation from "../../../models/Recommendation.js";

export async function getFarmerDashboard(farmerId) {
  const [
    totalCrops,
    activeCrops,
    healthyCrops,
    needsAttentionCrops,
    activeProblems,
    pendingConsultations,
    activeConsultations,
    publishedRecommendations
  ] = await Promise.all([
    Crop.countDocuments({ farmerId }),
    Crop.countDocuments({ farmerId, healthStatus: { $ne: "archived" } }),
    Crop.countDocuments({ farmerId, healthStatus: "healthy" }),
    Crop.countDocuments({ farmerId, healthStatus: "needs-attention" }),
    Problem.countDocuments({ farmerId, status: { $ne: "resolved" } }),
    Consultation.countDocuments({ farmerId, status: "pending" }),
    Consultation.countDocuments({ farmerId, status: "accepted" }),
    Recommendation.countDocuments({ farmerId, status: "published" })
  ]);
  return {
    totalCrops,
    activeProblems,
    pendingConsultations,
    activeConsultations,
    publishedRecommendations,
    cropHealthPercent: activeCrops ? Math.round((healthyCrops / activeCrops) * 100) : null,
    needsAttentionCrops
  };
}
