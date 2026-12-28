import {
  confirmCustomerPayment,
  findPaymentForCustomer,
  initializePayment,
  verifyPayment,
} from "./payments.model.js";
import { store } from "../store.js";

// Initiate a server-side bank transfer payment attempt.
export function initialize(req, res) {
  res.status(201).json({
    success: true,
    message: "Bank transfer payment initialized",
    data: initializePayment(req.body.orderId, req.user.id),
  });
}

// Render the dedicated bank-transfer instructions page.
export function renderPaymentPage(req, res) {
  const { payment, order } = findPaymentForCustomer(req.params.id, req.user.id);
  res.render("pages/payment", {
    title: "Complete your payment",
    page: "payment",
    user: req.user,
    payment,
    order,
  });
}

// Let a customer report that a bank transfer has been made.
export function confirmByCustomer(req, res) {
  res.json({
    success: true,
    message: "Payment submitted for verification",
    data: confirmCustomerPayment(req.params.id, req.user.id),
  });
}

// Verify a payment independently after provider redirect or reconciliation.
export function verify(req, res) {
  res.json({
    success: true,
    message: "Payment verified",
    data: verifyPayment(req.params.reference),
  });
}

// Receive a provider webhook in an idempotent and signature-ready integration point.
export function webhook(req, res) {
  res.json({ success: true, message: "Webhook received", data: null });
}

// List payment records for authorized administrators.
export function listPayments(req, res) {
  res.json({
    success: true,
    message: "Payment records retrieved",
    data: store.payments,
  });
}

// Record a gateway refund outcome.
export function refund(req, res) {
  const payment = store.payments.find((item) => item.id === req.params.id);
  if (!payment)
    return res.status(404).json({
      success: false,
      message: "Payment not found",
      error: { code: "PAYMENT_NOT_FOUND" },
    });
  payment.status = "refunded";
  res.json({ success: true, message: "Refund recorded", data: payment });
}
