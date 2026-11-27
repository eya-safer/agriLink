import { listAvailableExperts } from "./expertService.js";

export async function listExperts(req, res, next) {
  try {
    const data = await listAvailableExperts(req.query);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}
