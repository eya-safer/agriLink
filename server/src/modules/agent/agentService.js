import mongoose from "mongoose";
import Conversation from "../../models/Conversation.js";
import Message from "../../models/Message.js";
import Crop from "../../models/Crop.js";
import Problem from "../../models/Problem.js";
import KnowledgeDocument from "../../models/KnowledgeDocument.js";
import Consultation from "../../models/Consultation.js";
import HttpError from "../../utils/HttpError.js";
import { callAgriLinkAI } from "./aiClient.js";

function requiredQuestion(input) {
  if (!input || typeof input.question !== "string" || !input.question.trim()) {
    throw new HttpError(400, "VALIDATION_ERROR", "A question is required.");
  }
  if (input.question.trim().length > 4000) {
    throw new HttpError(400, "VALIDATION_ERROR", "The question cannot exceed 4000 characters.");
  }
  return input.question.trim();
}

function optionalObjectId(value, field) {
  if (value === undefined || value === null || value === "") return undefined;
  if (!mongoose.isValidObjectId(value)) {
    throw new HttpError(400, "VALIDATION_ERROR", `${field} must be a valid ID.`);
  }
  return value;
}

function normalizeOptionalString(value, field, maxLength) {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") {
    throw new HttpError(400, "VALIDATION_ERROR", `${field} must be a string.`);
  }
  const result = value.trim();
  if (!result) return undefined;
  if (result.length > maxLength) {
    throw new HttpError(400, "VALIDATION_ERROR", `${field} is too long.`);
  }
  return result;
}

async function getFarmContext(user, input) {
  if (user.role !== "farmer") {
    if (input.problemId) {
      const problem = await Problem.findById(input.problemId).lean();
      if (!problem) throw new HttpError(404, "NOT_FOUND", "Problem not found.");
      const authorizedConsultation = await Consultation.exists({
        problemId: problem._id,
        expertId: user._id
      });
      if (problem.assignedExpertId?.toString() !== user._id.toString() && !authorizedConsultation) {
        throw new HttpError(403, "FORBIDDEN", "You are not authorized to use this problem context.");
      }
      const crop = problem.cropId ? await Crop.findById(problem.cropId).lean() : undefined;
      return {
        location: user.location,
        crop: crop?.name,
        variety: crop?.variety,
        area: crop?.area,
        area_unit: crop?.areaUnit === "acre" ? "acre" : crop?.areaUnit === "m2" ? "m2" : "ha",
        soil_type: crop?.soilType,
        irrigation_method: crop?.irrigationType,
        planting_date: crop?.plantingDate?.toISOString().slice(0, 10),
        growth_stage: crop?.healthStatus,
        symptoms: problem.symptoms?.join(", ") || problem.description,
        recent_treatments: undefined,
        notes: [crop?.notes, problem.title, problem.description].filter(Boolean).join("\n")
      };
    }
    if (input.cropId) {
      const crop = await Crop.findById(input.cropId).lean();
      if (!crop) throw new HttpError(404, "NOT_FOUND", "Crop not found.");
      const [assignedProblem, authorizedConsultation] = await Promise.all([
        Problem.exists({ cropId: crop._id, assignedExpertId: user._id }),
        Consultation.exists({ farmerId: crop.farmerId, expertId: user._id })
      ]);
      if (!assignedProblem && !authorizedConsultation) {
        throw new HttpError(403, "FORBIDDEN", "You are not authorized to use this crop context.");
      }
      return {
        location: user.location,
        crop: crop.name,
        variety: crop.variety,
        area: crop.area,
        area_unit: crop.areaUnit,
        soil_type: crop.soilType,
        irrigation_method: crop.irrigationType,
        planting_date: crop.plantingDate?.toISOString().slice(0, 10),
        growth_stage: undefined,
        symptoms: undefined,
        recent_treatments: undefined,
        notes: crop.notes
      };
    }
    return undefined;
  }

  let crop;
  if (input.cropId) {
    crop = await Crop.findOne({ _id: input.cropId, farmerId: user._id }).lean();
    if (!crop) throw new HttpError(404, "NOT_FOUND", "Crop not found.");
  } else if (input.problemId) {
    const problem = await Problem.findOne({ _id: input.problemId, farmerId: user._id }).lean();
    if (!problem) throw new HttpError(404, "NOT_FOUND", "Problem not found.");
    if (problem.cropId) crop = await Crop.findOne({ _id: problem.cropId, farmerId: user._id }).lean();
  } else {
    crop = await Crop.findOne({ farmerId: user._id }).sort({ updatedAt: -1 }).lean();
  }

  let problem;
  if (input.problemId) {
    problem = await Problem.findOne({ _id: input.problemId, farmerId: user._id }).lean();
    if (!problem) throw new HttpError(404, "NOT_FOUND", "Problem not found.");
  }

  if (!crop && !problem && !user.location && !user.farmerProfile) return undefined;

  return {
    location: user.location,
    crop: crop?.name,
    variety: crop?.variety,
    area: crop?.area,
    area_unit: crop?.areaUnit === "acre" ? "acre" : crop?.areaUnit === "m2" ? "m2" : "ha",
    soil_type: crop?.soilType,
    irrigation_method: crop?.irrigationType,
    planting_date: crop?.plantingDate?.toISOString().slice(0, 10),
    growth_stage: crop?.healthStatus,
    symptoms: problem?.symptoms?.join(", ") || problem?.description,
    recent_treatments: undefined,
    notes: [crop?.notes, problem?.title, problem?.description].filter(Boolean).join("\n")
  };
}

async function normalizeSources(sources = []) {
  if (!Array.isArray(sources)) return [];

  const normalized = [];
  for (const source of sources) {
    if (!source || typeof source !== "object") continue;
    const document = typeof source.document === "string" ? source.document : undefined;
    const filename = typeof source.filename === "string" ? source.filename : undefined;
    const title = document || filename || "Agricultural document";
    let documentId;
    if (title !== "Agricultural document") {
      const knownDocument = await KnowledgeDocument.findOne({
        $or: [{ title }, { filePath: new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }]
      }).select("_id").lean();
      documentId = knownDocument?._id;
    }
    normalized.push({
      title,
      source: source.source || title,
      url: source.url,
      snippet: source.snippet || source.text,
      ...(documentId ? { documentId } : {}),
      page_start: source.page_start,
      page_end: source.page_end
    });
  }
  return normalized;
}

export async function chatWithAgent(user, input = {}) {
  const question = requiredQuestion(input);
  const conversationId = optionalObjectId(input.conversationId, "conversationId");
  const cropId = optionalObjectId(input.cropId, "cropId");
  const problemId = optionalObjectId(input.problemId, "problemId");
  const category = normalizeOptionalString(input.category, "category", 100);
  const language = normalizeOptionalString(input.language, "language", 20);

  let conversation;
  if (conversationId) {
    conversation = await Conversation.findOne({ _id: conversationId, userId: user._id, agentType: user.role });
    if (!conversation) throw new HttpError(404, "NOT_FOUND", "Conversation not found.");
  } else {
    conversation = await Conversation.create({
      userId: user._id,
      agentType: user.role,
      title: question.length > 80 ? `${question.slice(0, 77)}...` : question,
      ...(cropId ? { cropId } : {}),
      ...(problemId ? { problemId } : {})
    });
  }

  await Message.create({
    conversationId: conversation._id,
    senderId: user._id,
    senderRole: user.role,
    content: question
  });

  const farmContext = await getFarmContext(user, { cropId, problemId });
  const aiResult = await callAgriLinkAI({
    question,
    role: user.role,
    ...(category ? { category } : {}),
    ...(language ? { language } : {}),
    ...(farmContext ? { farm_context: farmContext } : {})
  });

  const sources = await normalizeSources(aiResult.sources);
  const aiMessage = await Message.create({
    conversationId: conversation._id,
    senderRole: "ai",
    content: aiResult.answer,
    sources
  });

  conversation.updatedAt = new Date();
  await conversation.save();

  return {
    conversationId: conversation._id,
    answer: aiResult.answer,
    sources,
    model: aiResult.model,
    selected_agent: aiResult.selected_agent,
    retrieval_count: aiResult.retrieval_count,
    farm_context_used: aiResult.farm_context_used,
    messageId: aiMessage._id
  };
}

export async function listAgentConversations(user) {
  return Conversation.find({ userId: user._id, agentType: user.role }).sort({ updatedAt: -1 }).lean();
}

export async function getAgentConversation(user, conversationId) {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new HttpError(400, "VALIDATION_ERROR", "A valid conversation ID is required.");
  }
  const conversation = await Conversation.findOne({ _id: conversationId, userId: user._id, agentType: user.role }).lean();
  if (!conversation) throw new HttpError(404, "NOT_FOUND", "Conversation not found.");
  const messages = await Message.find({ conversationId }).sort({ createdAt: 1 }).lean();
  return { conversation, messages };
}

export async function deleteAgentConversation(user, conversationId) {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new HttpError(400, "VALIDATION_ERROR", "A valid conversation ID is required.");
  }
  const conversation = await Conversation.findOne({ _id: conversationId, userId: user._id, agentType: user.role });
  if (!conversation) throw new HttpError(404, "NOT_FOUND", "Conversation not found.");
  await Message.deleteMany({ conversationId: conversation._id });
  await conversation.deleteOne();
  return { _id: conversation._id, deleted: true };
}
