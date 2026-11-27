import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    agentType: { type: String, enum: ["farmer", "expert"], required: true },
    title: { type: String, trim: true },
    cropId: { type: mongoose.Schema.Types.ObjectId, ref: "Crop" },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem" }
  },
  { timestamps: true }
);

conversationSchema.index({ userId: 1, agentType: 1, updatedAt: -1 });

export default mongoose.models.Conversation || mongoose.model("Conversation", conversationSchema);
