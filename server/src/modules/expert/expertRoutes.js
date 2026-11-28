import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth.js";
import { requireRole } from "../../middleware/roleMiddleware.js";
import { getDashboard } from "./dashboard/dashboardController.js";
import { listConsultations } from "./consultations/consultationController.js";
import {
  createRecommendation,
  listRecommendations,
  updateRecommendation
} from "./recommendations/recommendationController.js";
import {
  chat,
  deleteConversation,
  getConversation,
  listConversations
} from "../agent/agentController.js";

const router = Router();
router.use(requireAuth, requireRole("expert"));
router.get("/dashboard", getDashboard);
router.get("/consultations", listConsultations);
router.get("/recommendations", listRecommendations);
router.post("/recommendations", createRecommendation);
router.put("/recommendations/:recommendationId", updateRecommendation);
router.post("/agent/chat", chat);
router.get("/agent/conversations", listConversations);
router.get("/agent/conversations/:conversationId", getConversation);
router.delete("/agent/conversations/:conversationId", deleteConversation);

export default router;
