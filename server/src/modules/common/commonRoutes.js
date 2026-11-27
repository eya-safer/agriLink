import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth.js";
import {
  getNotifications,
  getProfile,
  markNotificationRead,
  updateProfile
} from "./commonController.js";

const router = Router();
router.use(requireAuth);
router.get("/profile", getProfile);
router.put("/profile", updateProfile);
router.get("/notifications", getNotifications);
router.patch("/notifications/:notificationId/read", markNotificationRead);

export default router;
