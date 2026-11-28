import test from "node:test";
import assert from "node:assert/strict";
import HttpError from "../src/utils/HttpError.js";
import {
  createExpertRecommendation,
  listExpertRecommendations,
  updateExpertRecommendation
} from "../src/modules/expert/recommendations/recommendationService.js";

test("expert recommendation filters validate status before database access", async () => {
  await assert.rejects(listExpertRecommendations("expert-id", "unknown"), (error) =>
    error instanceof HttpError && error.statusCode === 400
  );
});

test("expert recommendation creation validates its required content before database access", async () => {
  await assert.rejects(createExpertRecommendation("expert-id", {
    farmerId: "farmer-id",
    title: "",
    content: ""
  }), (error) => error instanceof HttpError && error.statusCode === 400);
});

test("expert recommendation updates reject malformed IDs before database access", async () => {
  await assert.rejects(updateExpertRecommendation("expert-id", "invalid-id", {}), (error) =>
    error instanceof HttpError && error.statusCode === 400
  );
});
