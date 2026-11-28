import Consultation from "../../../models/Consultation.js";
import HttpError from "../../../utils/HttpError.js";

const consultationStatuses = ["pending", "accepted", "rejected", "completed"];

export async function listExpertConsultations(expertId, status) {
  const filter = { expertId };
  if (status) {
    if (!consultationStatuses.includes(status)) {
      throw new HttpError(400, "VALIDATION_ERROR", "Invalid consultation status.");
    }
    filter.status = status;
  }

  return Consultation.find(filter)
    .populate("farmerId", "firstName lastName avatar location")
    .populate("problemId", "title")
    .sort({ createdAt: -1 });
}
