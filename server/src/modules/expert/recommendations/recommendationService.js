import mongoose from "mongoose";
import Consultation from "../../../models/Consultation.js";
import Crop from "../../../models/Crop.js";
import Problem from "../../../models/Problem.js";
import Recommendation from "../../../models/Recommendation.js";
import HttpError from "../../../utils/HttpError.js";

const recommendationStatuses = ["draft", "published", "archived"];
const editableFields = ["title", "content", "steps", "warnings", "status", "cropId", "problemId"];

function assertText(value, field, required) {
  if (value === undefined && !required) return;
  if (typeof value !== "string" || (required && !value.trim())) {
    throw new HttpError(400, "VALIDATION_ERROR", `${field} is required.`);
  }
  if (value.length > (field === "title" ? 150 : 5000)) {
    throw new HttpError(400, "VALIDATION_ERROR", `${field} is too long.`);
  }
}

function normalizeTextList(value, field) {
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== "string")) {
    throw new HttpError(400, "VALIDATION_ERROR", `${field} must be an array of strings.`);
  }
  return value.map((entry) => entry.trim()).filter(Boolean);
}

function pickEditableFields(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HttpError(400, "VALIDATION_ERROR", "A recommendation object is required.");
  }
  return Object.fromEntries(
    editableFields
      .filter((field) => Object.hasOwn(input, field))
      .map((field) => [field, input[field]])
  );
}

async function validateFarmerRelationship(expertId, farmerId) {
  if (!mongoose.isValidObjectId(farmerId)) {
    throw new HttpError(400, "VALIDATION_ERROR", "A valid farmer ID is required.");
  }
  const consultation = await Consultation.exists({ expertId, farmerId });
  if (!consultation) {
    throw new HttpError(404, "NOT_FOUND", "Farmer must have an existing consultation with you.");
  }
}

async function validateRelatedRecords(farmerId, fields) {
  for (const field of ["cropId", "problemId"]) {
    if (!Object.hasOwn(fields, field)) continue;
    if (fields[field] === "" || fields[field] === null) {
      fields[field] = null;
      continue;
    }
    if (!mongoose.isValidObjectId(fields[field])) {
      throw new HttpError(400, "VALIDATION_ERROR", `Invalid ${field}.`);
    }
    const Model = field === "cropId" ? Crop : Problem;
    const record = await Model.exists({ _id: fields[field], farmerId });
    if (!record) {
      throw new HttpError(404, "NOT_FOUND", `${field === "cropId" ? "Crop" : "Problem"} not found.`);
    }
  }
}

function validateFields(fields, { creating = false } = {}) {
  if (creating && (!Object.hasOwn(fields, "title") || !Object.hasOwn(fields, "content"))) {
    throw new HttpError(400, "VALIDATION_ERROR", "Recommendation title and content are required.");
  }
  for (const field of ["title", "content"]) {
    if (Object.hasOwn(fields, field)) assertText(fields[field], field, true);
  }
  for (const field of ["steps", "warnings"]) {
    if (Object.hasOwn(fields, field)) fields[field] = normalizeTextList(fields[field], field);
  }
  if (Object.hasOwn(fields, "status") && !recommendationStatuses.includes(fields.status)) {
    throw new HttpError(400, "VALIDATION_ERROR", "Invalid recommendation status.");
  }
  if (!creating && !Object.keys(fields).length) {
    throw new HttpError(400, "VALIDATION_ERROR", "At least one editable field is required.");
  }
  return fields;
}

export async function listExpertRecommendations(expertId, status) {
  const filter = { expertId, sourceType: "expert" };
  if (status) {
    if (!recommendationStatuses.includes(status)) {
      throw new HttpError(400, "VALIDATION_ERROR", "Invalid recommendation status.");
    }
    filter.status = status;
  }
  return Recommendation.find(filter)
    .populate("farmerId", "firstName lastName")
    .populate("cropId", "name variety")
    .populate("problemId", "title")
    .sort({ createdAt: -1 });
}

export async function createExpertRecommendation(expertId, input) {
  const fields = validateFields(pickEditableFields(input), { creating: true });
  if (!Object.hasOwn(input, "farmerId")) {
    throw new HttpError(400, "VALIDATION_ERROR", "A farmer must be selected.");
  }
  await validateFarmerRelationship(expertId, input.farmerId);
  await validateRelatedRecords(input.farmerId, fields);
  const recommendation = await Recommendation.create({
    ...fields,
    farmerId: input.farmerId,
    expertId,
    sourceType: "expert",
    status: fields.status || "published"
  });
  await recommendation.populate("farmerId", "firstName lastName");
  await recommendation.populate("cropId", "name variety");
  await recommendation.populate("problemId", "title");
  return recommendation;
}

export async function updateExpertRecommendation(expertId, recommendationId, input) {
  if (!mongoose.isValidObjectId(recommendationId)) {
    throw new HttpError(400, "VALIDATION_ERROR", "Invalid recommendation ID.");
  }
  const recommendation = await Recommendation.findOne({
    _id: recommendationId,
    expertId,
    sourceType: "expert"
  });
  if (!recommendation) throw new HttpError(404, "NOT_FOUND", "Recommendation not found.");

  const fields = validateFields(pickEditableFields(input));
  await validateRelatedRecords(recommendation.farmerId, fields);
  const updated = await Recommendation.findOneAndUpdate(
    { _id: recommendationId, expertId, sourceType: "expert" },
    { $set: fields },
    { new: true, runValidators: true }
  )
    .populate("farmerId", "firstName lastName")
    .populate("cropId", "name variety")
    .populate("problemId", "title");
  if (!updated) throw new HttpError(404, "NOT_FOUND", "Recommendation not found.");
  return updated;
}
