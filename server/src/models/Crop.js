import mongoose from "mongoose";

const cropSchema = new mongoose.Schema(
  {
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      alias: "owner"
    },
    name: { type: String, required: true, trim: true },
    variety: { type: String, trim: true },
    image: { type: String, trim: true },
    area: { type: Number, min: 0 },
    areaUnit: { type: String, trim: true },
    plantingDate: Date,
    harvestDate: Date,
    soilType: { type: String, trim: true },
    irrigationType: { type: String, trim: true },
    healthStatus: {
      type: String,
      enum: ["healthy", "needs-attention", "archived"],
      default: "healthy"
    },
    notes: { type: String, trim: true }
  },
  { timestamps: true }
);

cropSchema.index({ farmerId: 1, createdAt: -1 });

cropSchema.pre("find", function () {
  const filter = this.getFilter();
  if ("owner" in filter && !("farmerId" in filter)) {
    filter.farmerId = filter.owner;
    delete filter.owner;
    this.setQuery(filter);
  }
});

export default mongoose.models.Crop || mongoose.model("Crop", cropSchema);
