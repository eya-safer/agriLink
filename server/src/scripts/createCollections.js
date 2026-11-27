import "dotenv/config";
import mongoose from "mongoose";
import { connectDatabase } from "../config/database.js";
import User from "../models/User.js";
import Crop from "../models/Crop.js";
import Problem from "../models/Problem.js";
import Consultation from "../models/Consultation.js";
import Message from "../models/Message.js";
import Recommendation from "../models/Recommendation.js";
import Conversation from "../models/Conversation.js";
import KnowledgeDocument from "../models/KnowledgeDocument.js";
import Notification from "../models/Notification.js";

const models = [
  User,
  Crop,
  Problem,
  Consultation,
  Message,
  Recommendation,
  Conversation,
  KnowledgeDocument,
  Notification
];

let currentCollection = "database connection";

try {
  await connectDatabase();

  for (const model of models) {
    currentCollection = model.collection.name;
    const exists = await mongoose.connection.db
      .listCollections({ name: currentCollection }, { nameOnly: true })
      .hasNext();

    if (exists) {
      console.log(`Collection already exists: ${currentCollection}`);
    } else {
      await model.createCollection();
      console.log(`Created collection: ${currentCollection}`);
    }

    await model.createIndexes();
  }

  console.log("All model collections and indexes are ready.");
} catch (error) {
  const code =
    typeof error?.code === "string" || typeof error?.code === "number"
      ? error.code
      : "unavailable";
  const message = sanitizeErrorMessage(error?.message);
  console.error(`Failed to initialize ${currentCollection} (code=${code}): ${message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

function sanitizeErrorMessage(message) {
  return String(message || "Unknown database error")
    .replace(/mongodb(?:\+srv)?:\/\/\S+/gi, "[MongoDB URI redacted]")
    .replace(/\b(password|passwd|pwd)\s*[:=]\s*[^\s,;]+/gi, "$1=[REDACTED]");
}
