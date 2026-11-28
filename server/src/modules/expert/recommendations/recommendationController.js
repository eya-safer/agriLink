import {
  createExpertRecommendation,
  listExpertRecommendations,
  updateExpertRecommendation
} from "./recommendationService.js";

export async function listRecommendations(req, res, next) {
  try {
    const data = await listExpertRecommendations(req.user._id, req.query.status);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}

export async function createRecommendation(req, res, next) {
  try {
    const data = await createExpertRecommendation(req.user._id, req.body);
    return res.status(201).json({ data });
  } catch (error) {
    return next(error);
  }
}

export async function updateRecommendation(req, res, next) {
  try {
    const data = await updateExpertRecommendation(req.user._id, req.params.recommendationId, req.body);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}
