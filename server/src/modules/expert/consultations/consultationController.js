import { listExpertConsultations } from "./consultationService.js";

export async function listConsultations(req, res, next) {
  try {
    const data = await listExpertConsultations(req.user._id, req.query.status);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}
