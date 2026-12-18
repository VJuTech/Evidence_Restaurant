import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import {
  assign,
  assignments,
  createZone,
  update,
  zones,
} from "./delivery.controller.js";

// Delivery and logistics routes.
const router = Router();
router.get("/delivery-zones", zones);
router.post(
  "/admin/delivery-zones",
  authenticate,
  authorize("super_admin"),
  createZone,
);
router.get("/delivery/assignments", authenticate, assignments);
router.post(
  "/admin/delivery/assignments",
  authenticate,
  authorize("super_admin", "fulfilment_staff"),
  assign,
);
router.patch(
  "/delivery/assignments/:id/status",
  authenticate,
  authorize("delivery_personnel"),
  update,
);
export default router;
