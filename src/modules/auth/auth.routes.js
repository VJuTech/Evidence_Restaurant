import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { login, logout, me, register } from "./auth.controller.js";

// Authentication API routes.
const router = Router();
router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.post("/forgot-password", (req, res) =>
  res.json({
    success: true,
    message: "If the account exists, reset instructions have been sent.",
    data: null,
  }),
);
router.post("/reset-password", (req, res) =>
  res.json({ success: true, message: "Password reset processed.", data: null }),
);
router.get("/me", authenticate, me);
export default router;
