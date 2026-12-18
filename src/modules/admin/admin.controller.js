import crypto from "crypto";
import bcrypt from "bcryptjs";
import { audit, store } from "../store.js";

// Build the protected administrative dashboard summary.
export function dashboard(req, res) {
  const paid = store.orders.filter(
    (order) =>
      order.status !== "pending_payment" && order.status !== "cancelled",
  );
  const lowStock = store.products.filter(
    (product) => product.active && product.available && product.stock <= 15,
  );
  res.json({
    success: true,
    message: "Dashboard summary retrieved",
    data: {
      totalSales: paid.reduce((sum, order) => sum + Number(order.payable), 0),
      totalOrders: store.orders.length,
      pendingOrders: store.orders.filter(
        (order) => order.status === "pending_payment",
      ).length,
      completedOrders: store.orders.filter(
        (order) => order.status === "completed",
      ).length,
      foodSales: paid
        .filter((order) =>
          order.items.some(
            (item) =>
              store.products.find((product) => product.id === item.productId)
                ?.type === "food",
          ),
        )
        .reduce((sum, order) => sum + Number(order.payable), 0),
      clothingSales: paid
        .filter((order) =>
          order.items.some(
            (item) =>
              store.products.find((product) => product.id === item.productId)
                ?.type === "clothing",
          ),
        )
        .reduce((sum, order) => sum + Number(order.payable), 0),
      lowStock,
      activePromotions: store.coupons.filter((coupon) => coupon.active),
    },
  });
}

// Generate a filtered sales report.
export function salesReport(req, res) {
  res.json({
    success: true,
    message: "Sales report generated",
    data: {
      gross: store.orders.reduce((sum, o) => sum + o.subtotal, 0),
      discounts: store.orders.reduce((sum, o) => sum + o.discount, 0),
      delivery: store.orders.reduce((sum, o) => sum + o.deliveryFee, 0),
      refunds: 0,
      net: store.orders.reduce((sum, o) => sum + o.payable, 0),
      orders: store.orders,
    },
  });
}

// Return inventory records and movements.
export function inventory(req, res) {
  res.json({
    success: true,
    message: "Inventory retrieved",
    data: {
      products: store.products.map((p) => ({
        id: p.id,
        name: p.name,
        stock: p.stock,
        reserved: 0,
        sold: 0,
      })),
      movements: store.inventoryMovements,
    },
  });
}

// Return role-restricted audit records.
export function auditLogs(req, res) {
  res.json({
    success: true,
    message: "Audit logs retrieved",
    data: store.auditLogs,
  });
}

// Create a category.
export function createCategory(req, res) {
  const category = {
    id: `cat-${Date.now().toString(36)}`,
    name: req.body.name,
    description: req.body.description || "",
    type: req.body.type,
    active: req.body.active !== false,
  };
  store.categories.push(category);
  res
    .status(201)
    .json({ success: true, message: "Category created", data: category });
}

// Update a category.
export function updateCategory(req, res) {
  const category = store.categories.find((item) => item.id === req.params.id);
  if (!category)
    return res.status(404).json({
      success: false,
      message: "Category not found",
      error: { code: "CATEGORY_NOT_FOUND" },
    });
  Object.assign(category, req.body);
  res.json({ success: true, message: "Category updated", data: category });
}

// List registered customers and staff for account administration.
export function listUsers(req, res) {
  const users = store.users.map(({ password, ...safeUser }) => safeUser);
  res.json({
    success: true,
    message: "Users retrieved successfully",
    data: users,
  });
}

// Activate, suspend or deactivate a registered account.
export function updateUserStatus(req, res) {
  const user = store.users.find((item) => item.id === req.params.id);
  if (!user)
    return res.status(404).json({
      success: false,
      message: "User not found",
      error: { code: "USER_NOT_FOUND" },
    });
  user.status = req.body.status;
  audit(req.user.id, "UPDATE_USER_STATUS", user.id, { status: user.status });
  res.json({
    success: true,
    message: "User status updated",
    data: { ...user, password: undefined },
  });
}

// Create an authorized staff account with the selected platform role.
export function createStaff(req, res) {
  const existing = store.users.find(
    (item) => item.email.toLowerCase() === req.body.email.toLowerCase(),
  );
  if (existing)
    return res.status(409).json({
      success: false,
      message: "Email already registered",
      error: { code: "EMAIL_EXISTS" },
    });
  const user = {
    id: crypto.randomUUID(),
    name: req.body.name,
    email: req.body.email.toLowerCase(),
    phone: req.body.phone || "",
    password: bcrypt.hashSync(req.body.password, 12),
    role: req.body.role,
    status: req.body.status || "active",
  };
  store.users.push(user);
  audit(req.user.id, "CREATE_STAFF", user.id, {
    role: user.role,
    email: user.email,
  });
  res.status(201).json({
    success: true,
    message: "Staff account created",
    data: { ...user, password: undefined },
  });
}

// Publish or update a food or clothing product immediately.
export function saveProduct(req, res) {
  const productId = req.params.id;
  let product = productId
    ? store.products.find((item) => item.id === productId)
    : null;
  if (productId && !product)
    return res.status(404).json({
      success: false,
      message: "Product not found",
      error: { code: "PRODUCT_NOT_FOUND" },
    });
  if (!product) {
    if (!req.file)
      return res.status(422).json({
        success: false,
        message: "Product image is required",
        error: { code: "PRODUCT_IMAGE_REQUIRED" },
      });
    product = {
      id: crypto.randomUUID(),
      active: true,
      available: true,
      rating: 5,
      stock: 0,
      sizes: [],
      colours: [],
      image: `/public/uploads/${req.file.filename}`,
    };
    store.products.push(product);
  } else if (req.file) {
    product.image = `/public/uploads/${req.file.filename}`;
  }
  Object.assign(product, {
    name: req.body.name,
    description: req.body.description || "",
    type: req.body.type,
    categoryId: req.body.categoryId,
    price: String(req.body.price),
    discountPrice: req.body.discountPrice
      ? String(req.body.discountPrice)
      : null,
    stock: Number(req.body.stock || 0),
    sizes:
      typeof req.body.sizes === "string"
        ? req.body.sizes
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        : req.body.sizes || product.sizes,
    colours:
      typeof req.body.colours === "string"
        ? req.body.colours
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        : req.body.colours || product.colours,
    active:
      req.body.active === undefined
        ? product.active
        : req.body.active === true || req.body.active === "true",
    available:
      req.body.available === undefined
        ? product.available
        : req.body.available === true || req.body.available === "true",
  });
  audit(
    req.user.id,
    productId ? "UPDATE_PRODUCT" : "CREATE_PRODUCT",
    product.id,
    { name: product.name },
  );
  res.status(productId ? 200 : 201).json({
    success: true,
    message: productId ? "Product updated" : "Product published",
    data: product,
  });
}

// Archive or restore a product while preserving historical order snapshots.
export function updateProductStatus(req, res) {
  const product = store.products.find((item) => item.id === req.params.id);
  if (!product)
    return res.status(404).json({
      success: false,
      message: "Product not found",
      error: { code: "PRODUCT_NOT_FOUND" },
    });
  product.active = req.body.active === true || req.body.active === "true";
  product.available =
    req.body.available === undefined
      ? product.active
      : req.body.available === true || req.body.available === "true";
  audit(req.user.id, "UPDATE_PRODUCT_STATUS", product.id, {
    active: product.active,
    available: product.available,
  });
  res.json({ success: true, message: "Product status updated", data: product });
}

// Adjust inventory and retain an auditable movement record.
export function adjustInventory(req, res) {
  const product = store.products.find((item) => item.id === req.params.id);
  if (!product)
    return res.status(404).json({
      success: false,
      message: "Product not found",
      error: { code: "PRODUCT_NOT_FOUND" },
    });
  const previous = product.stock;
  product.stock = Math.max(0, Number(req.body.stock));
  store.inventoryMovements.unshift({
    id: crypto.randomUUID(),
    productId: product.id,
    productName: product.name,
    previous,
    stock: product.stock,
    change: product.stock - previous,
    reason: req.body.reason || "Administrative stock adjustment",
    userId: req.user.id,
    timestamp: new Date().toISOString(),
  });
  audit(req.user.id, "ADJUST_INVENTORY", product.id, {
    previous,
    stock: product.stock,
  });
  res.json({ success: true, message: "Inventory adjusted", data: product });
}

// List all payment records for reconciliation and confirmation.
export function listPayments(req, res) {
  res.json({
    success: true,
    message: "Payment records retrieved",
    data: store.payments,
  });
}

// Independently confirm or reject a transaction from the administration workflow.
export function confirmPayment(req, res) {
  const payment = store.payments.find((item) => item.id === req.params.id);
  if (!payment)
    return res.status(404).json({
      success: false,
      message: "Payment not found",
      error: { code: "PAYMENT_NOT_FOUND" },
    });
  payment.status = req.body.status === "failed" ? "failed" : "successful";
  payment.verifiedAt = new Date().toISOString();
  payment.confirmedBy = req.user.id;
  const order = store.orders.find((item) => item.id === payment.orderId);
  if (order && payment.status === "successful") {
    order.status = "paid";
    order.statusHistory.push({
      status: "paid",
      timestamp: new Date().toISOString(),
      userId: req.user.id,
    });
  }
  audit(req.user.id, "CONFIRM_PAYMENT", payment.id, { status: payment.status });
  res.json({
    success: true,
    message: "Transaction status updated",
    data: payment,
  });
}

// Record an approved refund outcome.
export function refundPayment(req, res) {
  const payment = store.payments.find((item) => item.id === req.params.id);
  if (!payment)
    return res.status(404).json({
      success: false,
      message: "Payment not found",
      error: { code: "PAYMENT_NOT_FOUND" },
    });
  payment.status = "refunded";
  payment.refund = {
    amount: req.body.amount || payment.amount,
    reason: req.body.reason || "Administrative refund",
    timestamp: new Date().toISOString(),
    by: req.user.id,
  };
  const order = store.orders.find((item) => item.id === payment.orderId);
  if (order) {
    order.status = "refund_pending";
    order.statusHistory.push({
      status: "refund_pending",
      timestamp: new Date().toISOString(),
      userId: req.user.id,
    });
  }
  audit(req.user.id, "REFUND_PAYMENT", payment.id, payment.refund);
  res.json({ success: true, message: "Refund recorded", data: payment });
}

// Send an in-app message to one registered user or all registered customers.
export function sendMessage(req, res) {
  const audience =
    req.body.audience === "all"
      ? store.users.filter((item) => item.role === "customer")
      : store.users.filter((item) => req.body.userIds?.includes(item.id));
  const message = {
    id: crypto.randomUUID(),
    subject: req.body.subject,
    body: req.body.body,
    audience: req.body.audience,
    sentBy: req.user.id,
    sentAt: new Date().toISOString(),
    recipients: audience.map((item) => item.id),
  };
  store.messages.unshift(message);
  audience.forEach((user) =>
    store.notifications.unshift({
      id: crypto.randomUUID(),
      userId: user.id,
      title: req.body.subject,
      message: req.body.body,
      type: "admin_message",
      read: false,
      createdAt: new Date().toISOString(),
    }),
  );
  audit(req.user.id, "SEND_CUSTOMER_MESSAGE", message.id, {
    recipientCount: audience.length,
    subject: message.subject,
  });
  res
    .status(201)
    .json({ success: true, message: "Message sent", data: message });
}

// List prior administrative messages.
export function listMessages(req, res) {
  res.json({
    success: true,
    message: "Messages retrieved",
    data: store.messages,
  });
}

// Create or update a coupon promotion.
export function savePromotion(req, res) {
  let coupon = req.params.id
    ? store.coupons.find((item) => item.code === req.params.id)
    : null;
  if (req.params.id && !coupon)
    return res.status(404).json({
      success: false,
      message: "Promotion not found",
      error: { code: "PROMOTION_NOT_FOUND" },
    });
  if (!coupon) {
    coupon = { used: 0 };
    store.coupons.push(coupon);
  }
  Object.assign(coupon, {
    code: req.body.code.toUpperCase(),
    type: req.body.type || "percentage",
    value: Number(req.body.value),
    maxDiscount: req.body.maxDiscount ? Number(req.body.maxDiscount) : null,
    minimum: Number(req.body.minimum || 0),
    limit: Number(req.body.limit || 1000),
    active: req.body.active !== false,
    startAt: req.body.startAt || null,
    endAt: req.body.endAt || null,
  });
  audit(
    req.user.id,
    req.params.id ? "UPDATE_PROMOTION" : "CREATE_PROMOTION",
    coupon.code,
    { value: coupon.value },
  );
  res
    .status(req.params.id ? 200 : 201)
    .json({ success: true, message: "Promotion saved", data: coupon });
}

// List delivery zones and personnel from the shared administration store.
export function listDelivery(req, res) {
  res.json({
    success: true,
    message: "Delivery management data retrieved",
    data: {
      zones: store.deliveryZones,
      personnel: store.users.filter(
        (item) => item.role === "delivery_personnel",
      ),
      assignments: store.deliveries,
    },
  });
}

// Create or update a delivery zone and fee.
export function saveDeliveryZone(req, res) {
  const zone = req.params.id
    ? store.deliveryZones.find((item) => item.id === req.params.id)
    : null;
  if (req.params.id && !zone)
    return res.status(404).json({
      success: false,
      message: "Zone not found",
      error: { code: "ZONE_NOT_FOUND" },
    });
  if (!zone) {
    const created = {
      id: crypto.randomUUID(),
      name: req.body.name,
      fee: Number(req.body.fee),
      active: req.body.active !== false,
    };
    store.deliveryZones.push(created);
    audit(req.user.id, "CREATE_DELIVERY_ZONE", created.id, {
      name: created.name,
    });
    return res
      .status(201)
      .json({ success: true, message: "Delivery zone created", data: created });
  }
  Object.assign(zone, {
    name: req.body.name,
    fee: Number(req.body.fee),
    active: req.body.active !== false,
  });
  audit(req.user.id, "UPDATE_DELIVERY_ZONE", zone.id, { name: zone.name });
  res.json({ success: true, message: "Delivery zone updated", data: zone });
}
