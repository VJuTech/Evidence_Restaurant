import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { listNotifications } from "./notifications.controller.js";

// Customer notification routes.
const router = Router();
router.get("/notifications", authenticate, listNotifications);
export default router;
