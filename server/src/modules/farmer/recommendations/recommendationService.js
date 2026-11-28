import Recommendation from "../../../models/Recommendation.js";

export async function listFarmerRecommendations(farmerId) {
  return Recommendation.find({
    farmerId,
    sourceType: "expert",
    status: "published"
  })
    .populate("expertId", "firstName lastName expertProfile.specialties")
    .populate("cropId", "name variety")
    .populate("problemId", "title")
    .sort({ createdAt: -1 });
}
