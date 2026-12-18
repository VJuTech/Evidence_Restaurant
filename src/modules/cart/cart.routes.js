import { Router } from "express";
import {
  addItem,
  clearCart,
  getCart,
  removeItem,
  updateItem,
} from "./cart.controller.js";

// Shopping cart API routes.
const router = Router();
router.get("/", getCart);
router.post("/items", addItem);
router.patch("/items/:id", updateItem);
router.delete("/items/:id", removeItem);
router.delete("/", clearCart);
export default router;
