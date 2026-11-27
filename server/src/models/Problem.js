import mongoose from "mongoose";

const analysisSourceSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true },
    source: { type: String, trim: true },
    url: { type: String, trim: true },
    snippet: { type: String, trim: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: "KnowledgeDocument" }
  },
  { _id: false }
);

const aiAnalysisSchema = new mongoose.Schema(
  {
    summary: { type: String, trim: true },
    possibleCauses: { type: [{ type: String, trim: true }], default: [] },
    suggestedActions: { type: [{ type: String, trim: true }], default: [] },
    warnings: { type: [{ type: String, trim: true }], default: [] },
    confidence: { type: Number, min: 0, max: 1 },
    sources: { type: [analysisSourceSchema], default: [] },
    analyzedAt: Date
  },
  { _id: false }
);

const problemSchema = new mongoose.Schema(
  {
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    cropId: { type: mongoose.Schema.Types.ObjectId, ref: "Crop" },
    assignedExpertId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, trim: true },
    symptoms: { type: [{ type: String, trim: true }], default: [] },
    images: { type: [{ type: String, trim: true }], default: [] },
    severity: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    status: { type: String, enum: ["new", "under-review", "resolved"], default: "new" },
    aiAnalysis: { type: aiAnalysisSchema }
  },
  { timestamps: true }
);

problemSchema.index({ farmerId: 1, createdAt: -1 });
problemSchema.index({ assignedExpertId: 1, status: 1 });

export default mongoose.models.Problem || mongoose.model("Problem", problemSchema);
