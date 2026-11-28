import test from "node:test";
import assert from "node:assert/strict";
import HttpError from "../src/utils/HttpError.js";
import {
  createFarmerCrop,
  listFarmerCrops,
  updateFarmerCrop
} from "../src/modules/farmer/crops/cropService.js";
import {
  createFarmerProblem,
  listFarmerProblems
} from "../src/modules/farmer/problems/problemService.js";
import { createFarmerConsultation } from "../src/modules/farmer/consultations/consultationService.js";
import { listExpertConsultations } from "../src/modules/expert/consultations/consultationService.js";
import { updateUserProfile } from "../src/modules/common/commonService.js";
import { chatWithAgent } from "../src/modules/agent/agentService.js";

test("crop service rejects invalid input and filters before database access", async () => {
  await assert.rejects(createFarmerCrop("farmer-id", {}), (error) =>
    error instanceof HttpError && error.statusCode === 400
  );
  await assert.rejects(updateFarmerCrop("farmer-id", "crop-id", {}), (error) =>
    error instanceof HttpError && error.statusCode === 400
  );
  await assert.rejects(listFarmerCrops("farmer-id", { healthStatus: "unknown" }), (error) =>
    error instanceof HttpError && error.statusCode === 400
  );
});

test("problem service rejects malformed reports and filter values before database access", async () => {
  await assert.rejects(createFarmerProblem("farmer-id", { title: "", description: "Symptoms" }), (error) =>
    error instanceof HttpError && error.statusCode === 400
  );
  await assert.rejects(createFarmerProblem("farmer-id", {
    title: "Leaf spots",
    description: "Spots appeared yesterday.",
    symptoms: "not-an-array"
  }), (error) => error instanceof HttpError && error.statusCode === 400);
  await assert.rejects(listFarmerProblems("farmer-id", { status: "unknown" }), (error) =>
    error instanceof HttpError && error.statusCode === 400
  );
});

test("consultation requests require an expert ID before database access", async () => {
  await assert.rejects(createFarmerConsultation("farmer-id", {
    subject: "Crop advice"
  }), (error) => error instanceof HttpError && error.statusCode === 400);
});

test("expert consultation filters reject invalid statuses before database access", async () => {
  await assert.rejects(listExpertConsultations("expert-id", "unknown"), (error) =>
    error instanceof HttpError && error.statusCode === 400
  );
});

test("profile updates reject empty and malformed input before database access", async () => {
  await assert.rejects(updateUserProfile("user-id", "farmer", {}), (error) =>
    error instanceof HttpError && error.statusCode === 400
  );
  await assert.rejects(updateUserProfile("user-id", "farmer", { email: "invalid" }), (error) =>
    error instanceof HttpError && error.statusCode === 400
  );
});

test("AI chat rejects empty questions before database or AI access", async () => {
  await assert.rejects(chatWithAgent({ _id: "farmer-id", role: "farmer" }, {}), (error) =>
    error instanceof HttpError &&
    error.statusCode === 400 &&
    error.code === "VALIDATION_ERROR"
  );
});
