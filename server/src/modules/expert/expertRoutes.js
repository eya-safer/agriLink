import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth.js";
import { requireRole } from "../../middleware/roleMiddleware.js";
import { getDashboard } from "./dashboard/dashboardController.js";

const router = Router();
router.use(requireAuth, requireRole("expert"));
router.get("/dashboard", getDashboard);

export default router;
