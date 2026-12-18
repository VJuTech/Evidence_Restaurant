import { Router } from "express";
import { authorize } from "../../middleware/authorize.js";
import { cancel, detail, list, updateStatus } from "./orders.controller.js";

// Customer and administrative order routes.
const router = Router();
router.get("/", list);
router.get("/:id", detail);
router.post("/:id/cancel", cancel);
router.patch(
  "/admin/:id/status",
  authorize(
    "super_admin",
    "restaurant_manager",
    "clothing_manager",
    "fulfilment_staff",
  ),
  updateStatus,
);
export default router;
