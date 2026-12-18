import crypto from "crypto";
import { store, audit } from "../store.js";

// Assign an order to a delivery person.
export function assignDelivery(orderId, riderId, userId) {
  const order = store.orders.find((item) => item.id === orderId);
  if (!order) {
    const e = new Error("Order not found");
    e.status = 404;
    throw e;
  }
  const assignment = {
    id: crypto.randomUUID(),
    orderId,
    riderId,
    status: "assigned",
    assignedAt: new Date().toISOString(),
    history: [],
  };
  store.deliveries.push(assignment);
  order.status = "assigned";
  audit(userId, "ASSIGN_DELIVERY", assignment.id, { orderId, riderId });
  return assignment;
}

// Update delivery progress and failed-attempt notes.
export function updateDeliveryStatus(id, status, riderId, reason) {
  const assignment = store.deliveries.find((item) => item.id === id);
  if (!assignment) {
    const e = new Error("Delivery assignment not found");
    e.status = 404;
    throw e;
  }
  if (assignment.riderId !== riderId) {
    const e = new Error("This delivery is not assigned to you");
    e.status = 403;
    throw e;
  }
  assignment.status = status;
  assignment.history.push({
    status,
    reason,
    timestamp: new Date().toISOString(),
  });
  if (status === "delivered") assignment.completedAt = new Date().toISOString();
  return assignment;
}
