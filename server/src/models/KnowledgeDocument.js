import mongoose from "mongoose";

const knowledgeDocumentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    source: { type: String, trim: true },
    url: { type: String, trim: true },
    filePath: { type: String, trim: true },
    category: { type: String, trim: true },
    crops: { type: [{ type: String, trim: true }], default: [] },
    language: { type: String, trim: true },
    roleAccess: {
      type: [{ type: String, enum: ["farmer", "expert"] }],
      default: []
    },
    processed: { type: Boolean, default: false }
  },
  { timestamps: true }
);

knowledgeDocumentSchema.index({ roleAccess: 1 });
knowledgeDocumentSchema.index({ category: 1 });
knowledgeDocumentSchema.index({ processed: 1 });

export default mongoose.models.KnowledgeDocument || mongoose.model("KnowledgeDocument", knowledgeDocumentSchema);
