import mongoose from "mongoose";

const recommendationSchema = new mongoose.Schema(
  {
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    cropId: { type: mongoose.Schema.Types.ObjectId, ref: "Crop" },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem" },
    expertId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    sourceType: { type: String, enum: ["ai", "expert"], required: true },
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
    steps: { type: [{ type: String, trim: true }], default: [] },
    warnings: { type: [{ type: String, trim: true }], default: [] },
    status: { type: String, enum: ["draft", "published", "archived"], default: "draft" }
  },
  { timestamps: true }
);

recommendationSchema.index({ farmerId: 1, createdAt: -1 });
recommendationSchema.index({ expertId: 1, createdAt: -1 });

export default mongoose.models.Recommendation || mongoose.model("Recommendation", recommendationSchema);
