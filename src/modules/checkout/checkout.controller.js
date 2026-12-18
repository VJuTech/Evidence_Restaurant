import { createOrder, quoteCheckout } from "./checkout.model.js";

// Calculate a checkout quote without trusting browser prices.
export function quote(req, res) {
  res.json({
    success: true,
    message: "Checkout quote calculated",
    data: quoteCheckout(req.body),
  });
}

// Create a pending order and preserve item snapshots.
export function create(req, res) {
  const order = createOrder(req.user, req.body);
  res.status(201).json({
    success: true,
    message: "Order created successfully",
    data: order,
  });
}
