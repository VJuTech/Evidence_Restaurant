import crypto from "crypto";
import { store, audit } from "../store.js";
import { bankTransferDetails } from "../../config/payment.js";

// Initialize a server-side bank transfer payment attempt.
export function initializePayment(orderId, userId) {
  const order = store.orders.find((item) => item.id === orderId);
  if (!order) {
    const e = new Error("Order not found");
    e.status = 404;
    throw e;
  }
  if (order.customerId !== userId) {
    const e = new Error("Order does not belong to this account");
    e.status = 403;
    throw e;
  }
  const payment = {
    id: crypto.randomUUID(),
    reference: `PAY-${crypto.randomBytes(12).toString("hex").toUpperCase()}`,
    orderId,
    provider: "bank_transfer",
    amount: order.payable,
    currency: "NGN",
    status: "pending",
    accountDetails: { ...bankTransferDetails },
    createdAt: new Date().toISOString(),
  };
  store.payments.push(payment);
  audit(userId, "INITIALIZE_PAYMENT", payment.id, {
    reference: payment.reference,
    amount: payment.amount,
  });
  return payment;
}

// Retrieve a payment and order for the authenticated customer.
export function findPaymentForCustomer(paymentId, userId) {
  const payment = store.payments.find((item) => item.id === paymentId);
  if (!payment) {
    const e = new Error("Payment not found");
    e.status = 404;
    throw e;
  }
  const order = store.orders.find((item) => item.id === payment.orderId);
  if (!order || order.customerId !== userId) {
    const e = new Error("Payment does not belong to this account");
    e.status = 403;
    throw e;
  }
  return { payment, order };
}

// Record a customer's claim that their bank transfer has been made.
export function confirmCustomerPayment(paymentId, userId) {
  const payment = store.payments.find((item) => item.id === paymentId);
  if (!payment) {
    const e = new Error("Payment not found");
    e.status = 404;
    throw e;
  }
  const order = store.orders.find((item) => item.id === payment.orderId);
  if (!order || order.customerId !== userId) {
    const e = new Error("Payment does not belong to this account");
    e.status = 403;
    throw e;
  }
  if (payment.status === "awaiting_confirmation") return payment;
  if (payment.status !== "pending") {
    const e = new Error("This payment cannot be confirmed");
    e.status = 409;
    throw e;
  }
  payment.status = "awaiting_confirmation";
  payment.customerConfirmedAt = new Date().toISOString();
  audit(userId, "CUSTOMER_CONFIRM_PAYMENT", payment.id, {
    reference: payment.reference,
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
