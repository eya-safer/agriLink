import mongoose from "mongoose";

const messageSourceSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true },
    source: { type: String, trim: true },
    url: { type: String, trim: true },
    snippet: { type: String, trim: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: "KnowledgeDocument" }
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    consultationId: { type: mongoose.Schema.Types.ObjectId, ref: "Consultation" },
    conversationId: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation" },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    senderRole: { type: String, enum: ["farmer", "expert", "ai"], required: true },
    content: { type: String, required: true, trim: true },
    attachments: { type: [{ type: String, trim: true }], default: [] },
    sources: { type: [messageSourceSchema], default: [] }
  },
  { timestamps: true }
);

messageSchema.pre("validate", function () {
  const hasConsultation = this.consultationId != null;
  const hasConversation = this.conversationId != null;

  if (hasConsultation === hasConversation) {
    this.invalidate("consultationId", "A message must belong to exactly one consultation or conversation.");
  }
  if (this.senderRole !== "ai" && !this.senderId) {
    this.invalidate("senderId", "A non-AI message requires a sender.");
  }
});

messageSchema.index({ consultationId: 1, createdAt: 1 });
messageSchema.index({ conversationId: 1, createdAt: 1 });

export default mongoose.models.Message || mongoose.model("Message", messageSchema);
