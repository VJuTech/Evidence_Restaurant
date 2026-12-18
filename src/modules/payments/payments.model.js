import crypto from "crypto";
import { store, audit } from "../store.js";

// Initialize a provider abstraction payment attempt.
export function initializePayment(orderId, userId) {
  const order = store.orders.find((item) => item.id === orderId);
  if (!order) {
    const e = new Error("Order not found");
    e.status = 404;
    throw e;
  }
  const payment = {
    id: crypto.randomUUID(),
    reference: `PAY-${crypto.randomBytes(12).toString("hex").toUpperCase()}`,
    orderId,
    provider: "paystack",
    amount: order.payable,
    currency: "NGN",
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  store.payments.push(payment);
  audit(userId, "INITIALIZE_PAYMENT", payment.id, {
    reference: payment.reference,
    amount: payment.amount,
  });
  return payment;
}

// Mark a verified payment and confirm its order once.
export function verifyPayment(reference) {
  const payment = store.payments.find((item) => item.reference === reference);
  if (!payment) {
    const e = new Error("Payment reference not found");
    e.status = 404;
    throw e;
  }
  if (payment.status === "successful") return payment;
  payment.status = "successful";
  payment.transactionId = `TX-${crypto.randomBytes(6).toString("hex")}`;
  payment.verifiedAt = new Date().toISOString();
  const order = store.orders.find((item) => item.id === payment.orderId);
  if (order && order.status === "pending_payment") {
    order.status = "paid";
    order.statusHistory.push({
      status: "paid",
      timestamp: new Date().toISOString(),
      userId: "payment-verification",
    });
  }
  return payment;
}
