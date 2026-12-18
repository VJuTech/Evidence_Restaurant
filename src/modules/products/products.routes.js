import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import {
  archive,
  adminSave,
  categories,
  clothing,
  detail,
  food,
  list,
} from "./products.controller.js";

// Public and administrative product routes.
const router = Router();
router.get("/", list);
router.get("/food", food);
router.get("/clothing", clothing);
router.get("/:id", detail);
router.post(
  "/admin-save",
  authenticate,
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  (req, res) => adminSave(req, res),
);
router.patch(
  "/admin-save/:id",
  authenticate,
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  (req, res) => adminSave(req, res),
);
router.delete(
  "/:id",
  authenticate,
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  archive,
);
export { categories };
export default router;
