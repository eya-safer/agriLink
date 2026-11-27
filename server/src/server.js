import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDatabase } from "./config/database.js";
import apiRouter from "./routes/index.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json());
app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "agrilink-api" }));
app.use("/api", apiRouter);
app.use(notFoundHandler);
app.use(errorHandler);

const port = process.env.PORT || 5000;
connectDatabase()
  .then(() => app.listen(port, () => console.log(`AgriLink API listening on ${port}`)))
  .catch((error) => {
    console.error(`Could not connect to MongoDB: ${getDatabaseFailureDetails(error)}`);
    process.exit(1);
  });

function getDatabaseFailureDetails(error) {
  if (!process.env.MONGODB_URI) {
    return "MONGODB_URI is missing or empty; check server/.env. (code=unavailable)";
  }

  const errors = [];
  const pending = [error];
  const seen = new Set();
  while (pending.length > 0) {
    const current = pending.pop();
    if (!current || seen.has(current)) continue;
    seen.add(current);
    errors.push(current);
    if (current.cause) pending.push(current.cause);
    const servers = current.reason?.servers;
    if (servers && typeof servers.values === "function") {
      for (const server of servers.values()) {
        if (server.error) pending.push(server.error);
      }
    }
  }

  const details = errors
    .map((item) => `${item.name || ""} ${item.code || ""} ${item.message || ""}`)
    .join(" ")
    .toLowerCase();
  const codes = errors.map((item) => item.code).filter((code) => code !== undefined && code !== null);
  const code = codes.length > 0 ? codes[codes.length - 1] : "unavailable";
  const message = [...new Set(errors
    .map((item) => item.message)
    .filter(Boolean)
    .map(sanitizeDatabaseErrorMessage))]
    .join(" | ")
    .slice(0, 1000) || "No driver error message available";

  let category = "connection failure; check URI format, Atlas Network Access, and credentials";
  if (/mongoparseerror|invalid (mongodb )?(uri|scheme|connection string)|uri malformed/.test(details)) {
    category = "invalid MongoDB URI";
  } else if (/authentication failed|bad auth|not authorized|authenticationfailed|(?:^|\s)(?:18|8000)(?:\s|$)/.test(details)) {
    category = "Atlas authentication failed";
  } else if (/\benotfound\b|\beai_again\b|dns/.test(details)) {
    category = "Atlas DNS lookup failed";
  } else if (/\betimedout\b|server selection timed out|connection timed out/.test(details)) {
    category = "connection timed out; check Atlas Network Access and outbound connectivity";
  } else if (/\beconnrefused\b|\beconnreset\b|\benetunreach\b|\behostunreach\b/.test(details)) {
    category = "network connection failed; check Atlas Network Access and firewall settings";
  }

  return `${category} (code=${code}; message=${message})`;
}

function sanitizeDatabaseErrorMessage(message) {
  return String(message)
    .replace(/mongodb(?:\+srv)?:\/\/\S+/gi, "[MongoDB URI redacted]")
    .replace(/\b(password|passwd|pwd)\s*[:=]\s*[^\s,;]+/gi, "$1=[REDACTED]");
}
