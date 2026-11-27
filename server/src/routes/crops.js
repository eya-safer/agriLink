import { Router } from "express";
import { createCrop, listCrops } from "../controllers/cropController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireRole } from "../middleware/roleMiddleware.js";

const router = Router();
router.use(requireAuth, requireRole("farmer"));
router.get("/", listCrops);
router.post("/", createCrop);

export default router;
