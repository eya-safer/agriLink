import mongoose from "mongoose";

const consultationSchema = new mongoose.Schema(
  {
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    expertId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem" },
    subject: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "completed"],
      default: "pending"
    }
  },
  { timestamps: true }
);

consultationSchema.index({ farmerId: 1, createdAt: -1 });
consultationSchema.index({ expertId: 1, status: 1 });

export default mongoose.models.Consultation || mongoose.model("Consultation", consultationSchema);
