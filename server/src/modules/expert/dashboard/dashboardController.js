import { getExpertDashboard } from "./dashboardService.js";

export async function getDashboard(req, res, next) {
  try {
    const data = await getExpertDashboard(req.user._id);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}
