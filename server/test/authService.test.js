import test from "node:test";
import assert from "node:assert/strict";
import { AuthError, loginUser, registerUser } from "../src/modules/auth/authService.js";

test("registration rejects missing required fields before database access", async () => {
  await assert.rejects(registerUser({}), (error) =>
    error instanceof AuthError &&
    error.statusCode === 400 &&
    error.message === "First name is required."
  );
});

test("registration rejects invalid email, short password, and unsupported roles", async () => {
  const validFields = {
    firstName: "Amina",
    lastName: "Farmer",
    email: "amina@example.com",
    password: "a-secure-password",
    role: "farmer"
  };

  await assert.rejects(registerUser({ ...validFields, email: "invalid" }), (error) =>
    error instanceof AuthError && error.code === "VALIDATION_ERROR"
  );
  await assert.rejects(registerUser({ ...validFields, password: "short" }), (error) =>
    error instanceof AuthError && error.code === "VALIDATION_ERROR"
  );
  await assert.rejects(registerUser({ ...validFields, role: "admin" }), (error) =>
    error instanceof AuthError && error.code === "VALIDATION_ERROR"
  );
});

test("login rejects malformed email before database access", async () => {
  await assert.rejects(loginUser({ email: "invalid", password: "any-password" }), (error) =>
    error instanceof AuthError &&
    error.statusCode === 400 &&
    error.code === "VALIDATION_ERROR"
  );
});
