import {
  createFarmerConsultation,
  listFarmerConsultations
} from "./consultationService.js";

export async function listConsultations(req, res, next) {
  try {
    const data = await listFarmerConsultations(req.user._id, req.query.status);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}

export async function createConsultation(req, res, next) {
  try {
    const data = await createFarmerConsultation(req.user._id, req.body);
    return res.status(201).json({ data });
  } catch (error) {
    return next(error);
  }
}
