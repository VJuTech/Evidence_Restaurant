import { store, audit } from "../store.js";

// Return orders visible to the requesting role.
export function listOrders(user) {
  return user.role === "customer"
    ? store.orders.filter((order) => order.customerId === user.id)
    : store.orders;
}

// Return one order only when ownership or authorization is valid.
export function findOrder(id, user) {
  const order = store.orders.find((item) => item.id === id);
  if (!order) return null;
  if (user.role === "customer" && order.customerId !== user.id) return null;
  return order;
}

// Apply valid status transitions and retain status history.
export function transitionOrder(order, status, user) {
  const allowed = [
    "pending_payment",
    "paid",
    "confirmed",
    "processing",
    "ready_for_dispatch",
    "assigned",
    "out_for_delivery",
    "delivered",
    "completed",
    "cancelled",
    "refund_pending",
    "refunded",
    "delivery_failed",
  ];
  if (!allowed.includes(status)) {
    const e = new Error("Invalid order status");
    e.status = 422;
    throw e;
  }
  order.status = status;
  order.statusHistory.push({
    status,
    timestamp: new Date().toISOString(),
    userId: user.id,
  });
  audit(user.id, "UPDATE_ORDER_STATUS", order.id, { status });
  return order;
}
