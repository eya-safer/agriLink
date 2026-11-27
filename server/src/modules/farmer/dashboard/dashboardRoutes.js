import { Router } from "express";
import { requireAuth } from "../../../middleware/requireAuth.js";
import { requireRole } from "../../../middleware/roleMiddleware.js";
import { getDashboard } from "./dashboardController.js";

const router = Router();
router.use(requireAuth, requireRole("farmer"));
router.get("/", getDashboard);

export default router;
