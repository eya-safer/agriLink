import mongoose from "mongoose";
import Consultation from "../../../models/Consultation.js";
import Problem from "../../../models/Problem.js";
import HttpError from "../../../utils/HttpError.js";
import { requireAvailableExpert } from "../experts/expertService.js";

const consultationStatuses = ["pending", "accepted", "rejected", "completed"];

export async function listFarmerConsultations(farmerId, status) {
  const filter = { farmerId };
  if (status) {
    if (!consultationStatuses.includes(status)) {
      throw new HttpError(400, "VALIDATION_ERROR", "Invalid consultation status.");
    }
    filter.status = status;
  }
  return Consultation.find(filter)
    .populate("expertId", "firstName lastName avatar location expertProfile.specialties expertProfile.rating")
    .populate("problemId", "title")
    .sort({ createdAt: -1 });
}

export async function createFarmerConsultation(farmerId, input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HttpError(400, "VALIDATION_ERROR", "A consultation request is required.");
  }
  if (!mongoose.isValidObjectId(input.expertId)) {
    throw new HttpError(400, "VALIDATION_ERROR", "A valid expert ID is required.");
  }
  if (typeof input.subject !== "string" || !input.subject.trim()) {
    throw new HttpError(400, "VALIDATION_ERROR", "Consultation subject is required.");
  }
  if (input.description !== undefined && typeof input.description !== "string") {
    throw new HttpError(400, "VALIDATION_ERROR", "Description must be a string.");
  }
  await requireAvailableExpert(input.expertId);

  let problemId;
  if (input.problemId !== undefined && input.problemId !== "") {
    if (!mongoose.isValidObjectId(input.problemId)) {
      throw new HttpError(400, "VALIDATION_ERROR", "Invalid problem ID.");
    }
    const problem = await Problem.exists({ _id: input.problemId, farmerId });
    if (!problem) throw new HttpError(404, "NOT_FOUND", "Problem not found.");
    problemId = input.problemId;
  }

  return Consultation.create({
    farmerId,
    expertId: input.expertId,
    problemId,
    subject: input.subject.trim(),
    description: typeof input.description === "string" ? input.description.trim() : undefined
  });
}
