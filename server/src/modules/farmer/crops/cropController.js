import {
  createFarmerCrop,
  deleteFarmerCrop,
  getFarmerCrop,
  listFarmerCrops,
  updateFarmerCrop
} from "./cropService.js";

export async function listCrops(req, res, next) {
  try {
    const data = await listFarmerCrops(req.user._id, req.query);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}

export async function createCrop(req, res, next) {
  try {
    const data = await createFarmerCrop(req.user._id, req.body);
    return res.status(201).json({ data });
  } catch (error) {
    return next(error);
  }
}

export async function getCrop(req, res, next) {
  try {
    const data = await getFarmerCrop(req.user._id, req.params.cropId);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}

export async function updateCrop(req, res, next) {
  try {
    const data = await updateFarmerCrop(req.user._id, req.params.cropId, req.body);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}

export async function removeCrop(req, res, next) {
  try {
    const data = await deleteFarmerCrop(req.user._id, req.params.cropId);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}
