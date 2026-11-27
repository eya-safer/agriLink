import User from "../../models/User.js";
import Notification from "../../models/Notification.js";
import HttpError from "../../utils/HttpError.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const commonFields = ["firstName", "lastName", "email", "phone", "avatar", "location", "bio"];
const farmerFields = ["farmName", "farmSize", "farmSizeUnit", "farmingType"];
const expertFields = ["specialties", "experienceYears", "certifications", "availability"];

function optionalText(value, field) {
  if (typeof value !== "string") {
    throw new HttpError(400, "VALIDATION_ERROR", `${field} must be a string.`);
  }
  return value.trim();
}

function optionalNumber(value, field) {
  if (value === "" || value === null) return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) {
    throw new HttpError(400, "VALIDATION_ERROR", `${field} must be a non-negative number.`);
  }
  return number;
}

function optionalTextList(value, field) {
  if (typeof value === "string") {
    return value.split(",").map((item) => item.trim()).filter(Boolean);
  }
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new HttpError(400, "VALIDATION_ERROR", `${field} must contain text values.`);
  }
  return value.map((item) => item.trim()).filter(Boolean);
}

export async function getUserProfile(userId) {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(404, "NOT_FOUND", "User profile not found.");
  return user;
}

export async function updateUserProfile(userId, role, input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HttpError(400, "VALIDATION_ERROR", "A profile object is required.");
  }
  const updates = {};
  for (const field of commonFields) {
    if (!Object.hasOwn(input, field)) continue;
    if (field === "email") {
      const email = optionalText(input.email, "Email").toLowerCase();
      if (!emailPattern.test(email)) throw new HttpError(400, "VALIDATION_ERROR", "Enter a valid email address.");
      updates.email = email;
    } else {
      updates[field] = optionalText(input[field], field);
    }
  }

  const profileKey = role === "farmer" ? "farmerProfile" : "expertProfile";
  if (Object.hasOwn(input, profileKey)) {
    const profile = input[profileKey];
    if (!profile || typeof profile !== "object" || Array.isArray(profile)) {
      throw new HttpError(400, "VALIDATION_ERROR", "The role profile must be an object.");
    }
    const fields = role === "farmer" ? farmerFields : expertFields;
    for (const field of fields) {
      if (!Object.hasOwn(profile, field)) continue;
      const path = `${profileKey}.${field}`;
      if ((field === "farmSize" || field === "experienceYears")) {
        const value = optionalNumber(profile[field], field);
        if (value !== undefined) updates[path] = value;
      } else if (field === "specialties" || field === "certifications") {
        updates[path] = optionalTextList(profile[field], field);
      } else {
        updates[path] = optionalText(profile[field], field);
      }
    }
  }

  if (!Object.keys(updates).length) {
    throw new HttpError(400, "VALIDATION_ERROR", "At least one editable profile field is required.");
  }
  const user = await User.findByIdAndUpdate(userId, { $set: updates }, {
    new: true,
    runValidators: true
  });
  if (!user) throw new HttpError(404, "NOT_FOUND", "User profile not found.");
  return user;
}

export async function listUserNotifications(userId, { unreadOnly = false, limit = 50 } = {}) {
  const filter = { userId };
  if (unreadOnly === "true" || unreadOnly === true) filter.isRead = false;
  const parsedLimit = Number(limit);
  const safeLimit = Number.isInteger(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 100) : 50;
  return Notification.find(filter).sort({ createdAt: -1 }).limit(safeLimit);
}

export async function markUserNotificationRead(userId, notificationId) {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { isRead: true } },
    { new: true }
  );
  if (!notification) throw new HttpError(404, "NOT_FOUND", "Notification not found.");
  return notification;
}
