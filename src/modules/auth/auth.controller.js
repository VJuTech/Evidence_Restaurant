import jwt from "jsonwebtoken";
import { environment } from "../../config/environment.js";
import {
  createCustomer,
  findUserByEmail,
  verifyPassword,
} from "./auth.model.js";
import { audit } from "../store.js";

// Define the persistent sign-in duration in milliseconds.
const REMEMBER_ME_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

// Issue a signed authentication token and set it in an HTTP-only cookie.
export function signSession(res, user, { rememberMe = true } = {}) {
  const token = jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    environment.jwtSecret,
    { expiresIn: rememberMe ? "30d" : "7d" },
  );
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure: environment.nodeEnv === "production",
  };
  if (rememberMe) cookieOptions.maxAge = REMEMBER_ME_MAX_AGE_MS;
  res.cookie("token", token, cookieOptions);
  return token;
}

// Register a new customer account.
export function register(req, res) {
  const user = createCustomer(req.body);
  audit(user.id, "REGISTER", "customer_account", { email: user.email });
  signSession(res, user);
  res.status(201).json({
    success: true,
    message: "Account created successfully",
    data: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
}

// Authenticate an existing customer or staff member.
export function login(req, res) {
  const user = findUserByEmail(req.body.email || "");
  const rememberMe =
    req.body.rememberMe === true || req.body.rememberMe === "true";
  if (
    !verifyPassword(user, req.body.password || "") ||
    user.status !== "active"
  )
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
      error: { code: "INVALID_CREDENTIALS" },
    });
  signSession(res, user, { rememberMe });
  audit(user.id, "LOGIN", "authentication", { email: user.email });
  res.json({
    success: true,
    message: "Login successful",
    data: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
}

// End the authenticated session.
export function logout(req, res) {
  res.clearCookie("token");
  res.json({ success: true, message: "Logout successful", data: null });
}

// Return the current authenticated user.
export function me(req, res) {
  res.json({
    success: true,
    message: "Profile retrieved successfully",
    data: req.user,
  });
}
