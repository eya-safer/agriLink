import User from "../../../models/User.js";
import HttpError from "../../../utils/HttpError.js";

function escapedSearch(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listAvailableExperts(query = {}) {
  const filter = { role: "expert", isActive: { $ne: false } };
  const search = typeof query.search === "string" ? query.search.trim().slice(0, 100) : "";
  const specialty = typeof query.specialty === "string" ? query.specialty.trim().slice(0, 100) : "";

  if (search) {
    const term = new RegExp(escapedSearch(search), "i");
    filter.$or = [
      { firstName: term },
      { lastName: term },
      { location: term },
      { "expertProfile.specialties": term },
      { "expertProfile.certifications": term }
    ];
  }
  if (specialty) {
    filter["expertProfile.specialties"] = new RegExp(escapedSearch(specialty), "i");
  }

  return User.find(filter)
    .select("firstName lastName avatar location bio expertProfile.specialties expertProfile.certifications expertProfile.experienceYears expertProfile.availability expertProfile.rating")
    .sort({ "expertProfile.rating": -1, firstName: 1, lastName: 1 })
    .limit(100)
    .lean();
}

export async function requireAvailableExpert(expertId) {
  const expert = await User.findOne({
    _id: expertId,
    role: "expert",
    isActive: { $ne: false }
  }).select("_id");
  if (!expert) throw new HttpError(404, "NOT_FOUND", "Active expert not found.");
  return expert;
}
