import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth.js";
import { requireRole } from "../../middleware/roleMiddleware.js";
import {
  createCrop,
  getCrop,
  listCrops,
  removeCrop,
  updateCrop
} from "./crops/cropController.js";
import {
  createProblem,
  getProblem,
  listProblems
} from "./problems/problemController.js";
import { listExperts } from "./experts/expertController.js";
import {
  createConsultation,
  listConsultations
} from "./consultations/consultationController.js";
import { listRecommendations } from "./recommendations/recommendationController.js";
import dashboardRouter from "./dashboard/dashboardRoutes.js";
import {
  chat,
  deleteConversation,
  getConversation,
  listConversations
} from "../agent/agentController.js";

const router = Router();
router.use("/dashboard", dashboardRouter);
router.use(requireAuth, requireRole("farmer"));

router.get("/crops", listCrops);
router.post("/crops", createCrop);
router.get("/crops/:cropId", getCrop);
router.put("/crops/:cropId", updateCrop);
router.delete("/crops/:cropId", removeCrop);

router.get("/problems", listProblems);
router.post("/problems", createProblem);
router.get("/problems/:problemId", getProblem);

router.get("/experts", listExperts);
router.get("/consultations", listConsultations);
router.post("/consultations", createConsultation);
router.get("/recommendations", listRecommendations);
router.post("/agent/chat", chat);
router.get("/agent/conversations", listConversations);
router.get("/agent/conversations/:conversationId", getConversation);
router.delete("/agent/conversations/:conversationId", deleteConversation);

export default router;
