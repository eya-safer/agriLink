import mongoose from "mongoose";

const farmerProfileSchema = new mongoose.Schema(
  {
    farmName: { type: String, trim: true },
    farmSize: { type: Number, min: 0 },
    farmSizeUnit: { type: String, trim: true },
    farmingType: { type: String, trim: true }
  },
  { _id: false }
);

const expertProfileSchema = new mongoose.Schema(
  {
    specialties: { type: [{ type: String, trim: true }], default: [] },
    experienceYears: { type: Number, min: 0 },
    certifications: { type: [{ type: String, trim: true }], default: [] },
    availability: { type: String, trim: true },
    rating: { type: Number, min: 0, max: 5 }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["farmer", "expert"], required: true },
    phone: { type: String, trim: true },
    avatar: { type: String, trim: true },
    location: { type: String, trim: true },
    bio: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    farmerProfile: { type: farmerProfileSchema },
    expertProfile: { type: expertProfileSchema }
  },
  { timestamps: true }
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 });
userSchema.index({ role: 1, isActive: 1 });

export default mongoose.models.User || mongoose.model("User", userSchema);
