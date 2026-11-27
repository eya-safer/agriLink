export function notFoundHandler(req, res) {
  res.status(404).json({ message: `No route found for ${req.method} ${req.path}.` });
}

export function errorHandler(error, _req, res, _next) {
  if (error.statusCode && error.code) {
    return res.status(error.statusCode).json({
      error: { code: error.code, message: error.message }
    });
  }
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: error.message }
    });
  }
  if (error.code === 11000) {
    return res.status(409).json({
      error: { code: "CONFLICT", message: "A record with that value already exists." }
    });
  }
  console.error(error);
  return res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "An unexpected server error occurred." }
  });
}
