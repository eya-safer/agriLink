import {
  AuthError,
  loginUser,
  registerUser,
  serializeUser
} from "./authService.js";

function handleAuthError(error, res, next) {
  if (error instanceof AuthError) {
    return res.status(error.statusCode).json({
      error: { code: error.code, message: error.message }
    });
  }
  if (error.code === 11000) {
    return res.status(409).json({
      error: { code: "EMAIL_ALREADY_EXISTS", message: "An account with this email already exists." }
    });
  }
  return next(error);
}

export async function register(req, res, next) {
  try {
    const data = await registerUser(req.body);
    return res.status(201).json({ data });
  } catch (error) {
    return handleAuthError(error, res, next);
  }
}

export async function login(req, res, next) {
  try {
    const data = await loginUser(req.body);
    return res.json({ data });
  } catch (error) {
    return handleAuthError(error, res, next);
  }
}

export function getCurrentUser(req, res) {
  return res.json({ data: { user: serializeUser(req.user) } });
}
