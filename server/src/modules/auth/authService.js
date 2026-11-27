import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../../models/User.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = ["farmer", "expert"];

export class AuthError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.name = "AuthError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

function requiredString(value, field) {
  if (typeof value !== "string" || !value.trim()) {
    throw new AuthError(400, "VALIDATION_ERROR", `${field} is required.`);
  }
  return value.trim();
}

function requiredPassword(value) {
  if (typeof value !== "string" || !value) {
    throw new AuthError(400, "VALIDATION_ERROR", "Password is required.");
  }
  return value;
}

function optionalString(value, field) {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") {
    throw new AuthError(400, "VALIDATION_ERROR", `${field} must be a string.`);
  }
  return value.trim() || undefined;
}

function optionalNumber(value, field) {
  if (value === undefined || value === null || value === "") return undefined;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) {
    throw new AuthError(400, "VALIDATION_ERROR", `${field} must be a non-negative number.`);
  }
  return number;
}

function optionalStringList(value, field) {
  if (value === undefined || value === null || value === "") return undefined;
  const entries = Array.isArray(value) ? value : String(value).split(",");
  if (entries.some((entry) => typeof entry !== "string")) {
    throw new AuthError(400, "VALIDATION_ERROR", `${field} must contain strings.`);
  }
  return entries.map((entry) => entry.trim()).filter(Boolean);
}

function normalizeProfile(role, input) {
  if (input === undefined || input === null) return undefined;
  if (typeof input !== "object" || Array.isArray(input)) {
    throw new AuthError(400, "VALIDATION_ERROR", "The role profile must be an object.");
  }

  const profile = role === "farmer"
    ? {
        farmName: optionalString(input.farmName, "farmName"),
        farmSize: optionalNumber(input.farmSize, "farmSize"),
        farmSizeUnit: optionalString(input.farmSizeUnit, "farmSizeUnit"),
        farmingType: optionalString(input.farmingType, "farmingType")
      }
    : {
        specialties: optionalStringList(input.specialties, "specialties"),
        experienceYears: optionalNumber(input.experienceYears, "experienceYears"),
        certifications: optionalStringList(input.certifications, "certifications"),
        availability: optionalString(input.availability, "availability")
      };

  const populatedProfile = Object.fromEntries(
    Object.entries(profile).filter(([, value]) => value !== undefined)
  );
  return Object.keys(populatedProfile).length ? populatedProfile : undefined;
}

function normalizeEmail(value) {
  const email = requiredString(value, "Email").toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    throw new AuthError(400, "VALIDATION_ERROR", "Enter a valid email address.");
  }
  return email;
}

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new AuthError(500, "AUTH_NOT_CONFIGURED", "Authentication is not configured.");
  }
  return process.env.JWT_SECRET;
}

function createToken(user) {
  return jwt.sign(
    {},
    getJwtSecret(),
    {
      subject: user._id.toString(),
      expiresIn: process.env.JWT_EXPIRES_IN || "7d"
    }
  );
}

export function serializeUser(user) {
  return {
    _id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    phone: user.phone,
    avatar: user.avatar,
    location: user.location,
    bio: user.bio,
    farmerProfile: user.farmerProfile,
    expertProfile: user.expertProfile,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

export async function registerUser(input = {}) {
  const firstName = requiredString(input.firstName, "First name");
  const lastName = requiredString(input.lastName, "Last name");
  const email = normalizeEmail(input.email);
  const password = requiredPassword(input.password);
  const role = requiredString(input.role, "Role").toLowerCase();

  if (password.length < 8) {
    throw new AuthError(400, "VALIDATION_ERROR", "Password must be at least 8 characters.");
  }
  if (!ROLES.includes(role)) {
    throw new AuthError(400, "VALIDATION_ERROR", "Role must be farmer or expert.");
  }

  getJwtSecret();
  if (await User.exists({ email })) {
    throw new AuthError(409, "EMAIL_ALREADY_EXISTS", "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    firstName,
    lastName,
    email,
    passwordHash,
    role,
    phone: optionalString(input.phone, "Phone"),
    avatar: optionalString(input.avatar, "Avatar"),
    location: optionalString(input.location, "Location"),
    bio: optionalString(input.bio, "Bio"),
    ...(role === "farmer"
      ? { farmerProfile: normalizeProfile(role, input.farmerProfile) }
      : { expertProfile: normalizeProfile(role, input.expertProfile) })
  });

  return { user: serializeUser(user), token: createToken(user) };
}

export async function loginUser(input = {}) {
  const email = normalizeEmail(input.email);
  const password = requiredPassword(input.password);
  getJwtSecret();

  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || user.isActive === false || !await bcrypt.compare(password, user.passwordHash || "")) {
    throw new AuthError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }

  return { user: serializeUser(user), token: createToken(user) };
}
