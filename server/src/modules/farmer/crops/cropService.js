import Crop from "../../../models/Crop.js";
import Problem from "../../../models/Problem.js";
import Recommendation from "../../../models/Recommendation.js";
import HttpError from "../../../utils/HttpError.js";

const editableFields = [
  "name",
  "variety",
  "image",
  "area",
  "areaUnit",
  "plantingDate",
  "harvestDate",
  "soilType",
  "irrigationType",
  "healthStatus",
  "notes"
];

function pickCropFields(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HttpError(400, "VALIDATION_ERROR", "A crop object is required.");
  }
  return Object.fromEntries(
    editableFields
      .filter((field) => Object.hasOwn(input, field))
      .map((field) => [field, input[field]])
  );
}

function escapedSearch(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listFarmerCrops(farmerId, { search, healthStatus } = {}) {
  const filter = { farmerId };
  if (healthStatus) {
    if (!["healthy", "needs-attention", "archived"].includes(healthStatus)) {
      throw new HttpError(400, "VALIDATION_ERROR", "Invalid crop health status.");
    }
    filter.healthStatus = healthStatus;
  }
  if (search) {
    const term = escapedSearch(String(search).trim().slice(0, 100));
    filter.$or = [
      { name: new RegExp(term, "i") },
      { variety: new RegExp(term, "i") }
    ];
  }
  return Crop.find(filter).sort({ createdAt: -1 });
}

export async function createFarmerCrop(farmerId, input) {
  const fields = pickCropFields(input);
  if (typeof fields.name !== "string" || !fields.name.trim()) {
    throw new HttpError(400, "VALIDATION_ERROR", "Crop name is required.");
  }
  return Crop.create({ ...fields, farmerId });
}

export async function getFarmerCrop(farmerId, cropId) {
  const crop = await Crop.findOne({ _id: cropId, farmerId });
  if (!crop) throw new HttpError(404, "NOT_FOUND", "Crop not found.");
  return crop;
}

export async function updateFarmerCrop(farmerId, cropId, input) {
  const fields = pickCropFields(input);
  if (!Object.keys(fields).length) {
    throw new HttpError(400, "VALIDATION_ERROR", "At least one editable crop field is required.");
  }
  if (Object.hasOwn(fields, "name") && (typeof fields.name !== "string" || !fields.name.trim())) {
    throw new HttpError(400, "VALIDATION_ERROR", "Crop name cannot be empty.");
  }
  const crop = await Crop.findOneAndUpdate(
    { _id: cropId, farmerId },
    { $set: fields },
    { new: true, runValidators: true }
  );
  if (!crop) throw new HttpError(404, "NOT_FOUND", "Crop not found.");
  return crop;
}

export async function deleteFarmerCrop(farmerId, cropId) {
  const crop = await Crop.findOne({ _id: cropId, farmerId });
  if (!crop) throw new HttpError(404, "NOT_FOUND", "Crop not found.");
  const [hasProblems, hasRecommendations] = await Promise.all([
    Problem.exists({ cropId: crop._id }),
    Recommendation.exists({ cropId: crop._id })
  ]);
  if (hasProblems || hasRecommendations) {
    throw new HttpError(409, "CROP_IN_USE", "This crop is linked to existing records and cannot be deleted.");
  }
  await crop.deleteOne();
  return { _id: crop._id, deleted: true };
}
