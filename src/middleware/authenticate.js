import jwt from "jsonwebtoken";
import { environment } from "../config/environment.js";

// Read a user session from cookie or bearer token.
export function authenticate(req, res, next) {
  const token =
    req.cookies?.token || req.headers.authorization?.replace(/^Bearer /, "");
  if (!token)
    return res.status(401).json({
      success: false,
      message: "Authentication required",
      error: { code: "AUTH_REQUIRED" },
    });
  try {
    req.user = jwt.verify(token, environment.jwtSecret);
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired session",
      error: { code: "INVALID_TOKEN" },
    });
  }
}
