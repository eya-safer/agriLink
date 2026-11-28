import HttpError from "../../utils/HttpError.js";

export async function callAgriLinkAI(input) {
  const baseUrl = (process.env.AI_SERVICE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
  const timeoutMs = Number(process.env.AI_SERVICE_TIMEOUT_MS || 120000);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(`${baseUrl}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal: controller.signal
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw new HttpError(504, "AI_TIMEOUT", "The AI service timed out.");
    }
    throw new HttpError(503, "AI_SERVICE_UNAVAILABLE", "The AI service is unavailable.");
  } finally {
    clearTimeout(timer);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new HttpError(502, "AI_INVALID_RESPONSE", "The AI service returned an invalid response.");
  }

  if (!response.ok) {
    const message = payload.detail || payload.error?.message || "The AI service could not process the request.";
    const status = response.status === 400 ? 400 : response.status === 503 ? 503 : 502;
    throw new HttpError(status, response.status === 400 ? "INVALID_AI_CONTEXT" : "AI_SERVICE_ERROR", String(message));
  }

  if (!payload.success || typeof payload.answer !== "string") {
    throw new HttpError(502, "AI_INVALID_RESPONSE", "The AI service returned no valid answer.");
  }

  return payload;
}
