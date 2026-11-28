import { listFarmerRecommendations } from "./recommendationService.js";

export async function listRecommendations(req, res, next) {
  try {
    const data = await listFarmerRecommendations(req.user._id);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}
