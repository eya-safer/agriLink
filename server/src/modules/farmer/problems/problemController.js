import {
  createFarmerProblem,
  getFarmerProblem,
  listFarmerProblems
} from "./problemService.js";

export async function listProblems(req, res, next) {
  try {
    const data = await listFarmerProblems(req.user._id, req.query);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}

export async function createProblem(req, res, next) {
  try {
    const data = await createFarmerProblem(req.user._id, req.body);
    return res.status(201).json({ data });
  } catch (error) {
    return next(error);
  }
}

export async function getProblem(req, res, next) {
  try {
    const data = await getFarmerProblem(req.user._id, req.params.problemId);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}
