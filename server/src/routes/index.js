import { Router } from "express";
import cropRouter from "./crops.js";
import authRouter from "../modules/auth/authRoutes.js";
import farmerRouter from "../modules/farmer/farmerRoutes.js";
import commonRouter from "../modules/common/commonRoutes.js";
import expertRouter from "../modules/expert/expertRoutes.js";

const router = Router();
router.get("/", (_req, res) => res.json({ message: "AgriLink API", version: "1.0.0" }));
router.use("/auth", authRouter);
router.use("/common", commonRouter);
router.use("/farmer", farmerRouter);
router.use("/expert", expertRouter);
router.use("/crops", cropRouter);

export default router;
