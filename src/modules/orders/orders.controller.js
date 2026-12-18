import { findOrder, listOrders, transitionOrder } from "./orders.model.js";

// List customer or administrative orders.
export function list(req, res) {
  res.json({
    success: true,
    message: "Orders retrieved successfully",
    data: listOrders(req.user),
  });
}

// Retrieve a single authorized order and status history.
export function detail(req, res) {
  const order = findOrder(req.params.id, req.user);
  if (!order)
    return res.status(404).json({
      success: false,
      message: "Order not found",
      error: { code: "ORDER_NOT_FOUND" },
    });
  res.json({
    success: true,
    message: "Order retrieved successfully",
    data: order,
  });
}

// Request customer cancellation when not yet paid.
export function cancel(req, res) {
  const order = findOrder(req.params.id, req.user);
  if (!order)
    return res.status(404).json({
      success: false,
      message: "Order not found",
      error: { code: "ORDER_NOT_FOUND" },
    });
  transitionOrder(order, "cancelled", req.user);
  res.json({
    success: true,
    message: "Order cancelled successfully",
    data: order,
  });
}

// Update an order status from an authorized staff dashboard.
export function updateStatus(req, res) {
  const order = findOrder(req.params.id, req.user);
  if (!order)
    return res.status(404).json({
      success: false,
      message: "Order not found",
      error: { code: "ORDER_NOT_FOUND" },
    });
  transitionOrder(order, req.body.status, req.user);
  res.json({ success: true, message: "Order status updated", data: order });
}
