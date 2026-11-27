import mongoose from "mongoose";
import Crop from "../../../models/Crop.js";
import Problem from "../../../models/Problem.js";
import HttpError from "../../../utils/HttpError.js";

const problemStatuses = ["new", "under-review", "resolved"];
const severities = ["low", "medium", "high"];

function pickProblemFields(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HttpError(400, "VALIDATION_ERROR", "A problem object is required.");
  }
  const fields = {};
  for (const field of ["title", "cropId", "description", "category", "symptoms", "images", "severity"]) {
    if (Object.hasOwn(input, field)) fields[field] = input[field];
  }
  return fields;
}

function normalizeTextList(value, field) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== "string")) {
    throw new HttpError(400, "VALIDATION_ERROR", `${field} must be an array of strings.`);
  }
  return value.map((entry) => entry.trim()).filter(Boolean);
}

function escapedSearch(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listFarmerProblems(farmerId, query = {}) {
  const filter = { farmerId };
  if (query.status) {
    if (!problemStatuses.includes(query.status)) {
      throw new HttpError(400, "VALIDATION_ERROR", "Invalid problem status.");
    }
    filter.status = query.status;
  }
  if (query.cropId) {
    if (!mongoose.isValidObjectId(query.cropId)) {
      throw new HttpError(400, "VALIDATION_ERROR", "Invalid crop ID.");
    }
    const crop = await Crop.exists({ _id: query.cropId, farmerId });
    if (!crop) throw new HttpError(404, "NOT_FOUND", "Crop not found.");
    filter.cropId = query.cropId;
  }
  if (query.search) {
    const term = escapedSearch(String(query.search).trim().slice(0, 100));
    filter.$or = [
      { title: new RegExp(term, "i") },
      { description: new RegExp(term, "i") }
    ];
  }
  return Problem.find(filter).populate("cropId", "name variety").sort({ createdAt: -1 });
}

export async function createFarmerProblem(farmerId, input) {
  const fields = pickProblemFields(input);
  for (const field of ["title", "description"]) {
    if (typeof fields[field] !== "string" || !fields[field].trim()) {
      throw new HttpError(400, "VALIDATION_ERROR", `${field} is required.`);
    }
  }
  if (fields.severity !== undefined && !severities.includes(fields.severity)) {
    throw new HttpError(400, "VALIDATION_ERROR", "Invalid problem severity.");
  }
  fields.symptoms = normalizeTextList(fields.symptoms, "symptoms");
  fields.images = normalizeTextList(fields.images, "images");
  if (fields.cropId) {
    if (!mongoose.isValidObjectId(fields.cropId)) {
      throw new HttpError(400, "VALIDATION_ERROR", "Invalid crop ID.");
    }
    const crop = await Crop.exists({ _id: fields.cropId, farmerId });
    if (!crop) throw new HttpError(404, "NOT_FOUND", "Crop not found.");
  }
  return Problem.create({ ...fields, farmerId });
}

export async function getFarmerProblem(farmerId, problemId) {
  const problem = await Problem.findOne({ _id: problemId, farmerId })
    .populate("cropId", "name variety")
    .populate("assignedExpertId", "firstName lastName avatar expertProfile.specialties");
  if (!problem) throw new HttpError(404, "NOT_FOUND", "Problem not found.");
  return problem;
}
