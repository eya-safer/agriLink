import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function requireAuth(req, res, next) {
  const authorization = req.headers.authorization;
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Authentication required." });
  if (!process.env.JWT_SECRET) return res.status(500).json({ message: "Authentication is not configured." });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select(
      "firstName lastName email role phone avatar location bio isActive farmerProfile expertProfile"
    );
    if (!user || user.isActive === false) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "The account for this token is unavailable." }
      });
    }
    req.user = user;
    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "The access token is invalid or expired." });
    }
    return next(error);
  }
}
