import jwt from "jsonwebtoken";
import { environment } from "../../config/environment.js";
import {
  createCustomer,
  findUserByEmail,
  verifyPassword,
} from "./auth.model.js";
import { audit } from "../store.js";

// Issue a signed authentication token and set it in an HTTP-only cookie.
export function signSession(res, user) {
  const token = jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    environment.jwtSecret,
    { expiresIn: "7d" },
  );
  res.cookie("token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: environment.nodeEnv === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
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
  if (
    !verifyPassword(user, req.body.password || "") ||
    user.status !== "active"
  )
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
      error: { code: "INVALID_CREDENTIALS" },
    });
  signSession(res, user);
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
