import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import {
  confirmByCustomer,
  initialize,
  verify,
  webhook,
  listPayments,
  refund,
} from "./payments.controller.js";

// Payment API routes.
const router = Router();
router.post("/initialize", authenticate, initialize);
router.post("/:id/customer-confirm", authenticate, confirmByCustomer);
router.get("/verify/:reference", authenticate, verify);
router.post("/webhook/:provider", webhook);
router.get("/admin/list", authenticate, authorize("super_admin"), listPayments);
router.post(
  "/admin/:id/refund",
  authenticate,
  authorize("super_admin"),
  refund,
);
export default router;
