import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { authorize } from "../../middleware/authorize.js";
import {
  auditLogs,
  createCategory,
  dashboard,
  inventory,
  salesReport,
  updateCategory,
  listUsers,
  updateUserStatus,
  createStaff,
  saveProduct,
  updateProductStatus,
  adjustInventory,
  listPayments,
  confirmPayment,
  refundPayment,
  sendMessage,
  listMessages,
  savePromotion,
  listDelivery,
  saveDeliveryZone,
} from "./admin.controller.js";
import {
  list as listOrders,
  updateStatus,
} from "../orders/orders.controller.js";
import { store } from "../store.js";

// Configure professional product image uploads with type and size restrictions.
const uploadDirectory = path.resolve(process.cwd(), "src", "public", "uploads");
fs.mkdirSync(uploadDirectory, { recursive: true });
const productImageStorage = multer.diskStorage({
  destination: (req, file, callback) => callback(null, uploadDirectory),
  filename: (req, file, callback) => {
    const safeExtension = path
      .extname(file.originalname)
      .toLowerCase()
      .replace(/[^a-z0-9.]/g, "");
    callback(
      null,
      `product-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExtension}`,
    );
  },
});
const productImageUpload = multer({
  storage: productImageStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype))
      return callback(new Error("Only JPG, PNG and WebP images are allowed"));
    callback(null, true);
  },
});

// Protected administrative management routes.
const router = Router();
router.get(
  "/dashboard",
  authorize(
    "super_admin",
    "restaurant_manager",
    "clothing_manager",
    "fulfilment_staff",
  ),
  dashboard,
);
router.get(
  "/reports/sales",
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  salesReport,
);
router.get(
  "/reports/orders",
  authorize(
    "super_admin",
    "restaurant_manager",
    "clothing_manager",
    "fulfilment_staff",
  ),
  (req, res) =>
    res.json({
      success: true,
      message: "Order report generated",
      data: store.orders,
    }),
);
router.get(
  "/reports/inventory",
  authorize("super_admin", "clothing_manager", "restaurant_manager"),
  inventory,
);
router.get("/reports/payments", authorize("super_admin"), (req, res) =>
  res.json({
    success: true,
    message: "Payment report generated",
    data: store.payments,
  }),
);
router.get(
  "/reports/deliveries",
  authorize("super_admin", "fulfilment_staff"),
  (req, res) =>
    res.json({
      success: true,
      message: "Delivery report generated",
      data: store.deliveries,
    }),
);
router.get(
  "/orders",
  authorize(
    "super_admin",
    "restaurant_manager",
    "clothing_manager",
    "fulfilment_staff",
  ),
  listOrders,
);
router.patch(
  "/orders/:id/status",
  authorize(
    "super_admin",
    "restaurant_manager",
    "clothing_manager",
    "fulfilment_staff",
  ),
  updateStatus,
);
router.get(
  "/inventory",
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  inventory,
);
router.get(
  "/inventory/movements",
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  inventory,
);
router.get(
  "/inventory/low-stock",
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  (req, res) =>
    res.json({
      success: true,
      message: "Low-stock products retrieved",
      data: store.products.filter((product) => product.stock <= 15),
    }),
);
router.patch(
  "/inventory/:id",
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  (req, res) =>
    res.json({ success: true, message: "Stock updated", data: req.body }),
);
router.post(
  "/categories",
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  createCategory,
);
router.patch(
  "/categories/:id",
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  updateCategory,
);
router.get("/audit-logs", authorize("super_admin"), auditLogs);
router.get("/users", authorize("super_admin"), listUsers);
router.patch("/users/:id/status", authorize("super_admin"), updateUserStatus);
router.post("/staff", authorize("super_admin"), createStaff);
router.post(
  "/products",
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  productImageUpload.single("image"),
  saveProduct,
);
router.patch(
  "/products/:id",
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  productImageUpload.single("image"),
  saveProduct,
);
router.patch(
  "/products/:id/status",
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  updateProductStatus,
);
router.patch(
  "/inventory/:id/adjust",
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  adjustInventory,
);
router.get("/payments", authorize("super_admin"), listPayments);
router.patch("/payments/:id/confirm", authorize("super_admin"), confirmPayment);
router.patch("/payments/:id/refund", authorize("super_admin"), refundPayment);
router.post("/messages/send", authorize("super_admin"), sendMessage);
router.get("/messages", authorize("super_admin"), listMessages);
router.post(
  "/promotions",
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  savePromotion,
);
router.patch(
  "/promotions/:id",
  authorize("super_admin", "restaurant_manager", "clothing_manager"),
  savePromotion,
);
router.get(
  "/deliveries",
  authorize("super_admin", "fulfilment_staff"),
  listDelivery,
);
router.post("/delivery-zones", authorize("super_admin"), saveDeliveryZone);
router.patch("/delivery-zones/:id", authorize("super_admin"), saveDeliveryZone);

// Import the order store through a small route helper.
function storeOrders(user) {
  return [];
}
export default router;
