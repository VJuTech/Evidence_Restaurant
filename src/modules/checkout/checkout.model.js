import crypto from "crypto";
import { store, audit, createReference } from "../store.js";
import { calculateCart } from "../cart/cart.model.js";

// Validate coupon and calculate checkout using server-side prices.
export function quoteCheckout({ couponCode, deliveryMethod = "delivery" }) {
  const cart = calculateCart();
  let discount = cart.discount;
  if (couponCode) {
    const coupon = store.coupons.find(
      (c) => c.code.toLowerCase() === couponCode.toLowerCase() && c.active,
    );
    if (!coupon) {
      const e = new Error("Invalid or expired coupon");
      e.status = 422;
      e.code = "INVALID_COUPON";
      throw e;
    }
    if (coupon.used >= coupon.limit) {
      const e = new Error("Coupon usage limit exhausted");
      e.status = 422;
      throw e;
    }
    if (cart.subtotal < coupon.minimum) {
      const e = new Error("Minimum purchase requirement not met");
      e.status = 422;
      throw e;
    }
    const couponDiscount =
      coupon.type === "percentage"
        ? (cart.subtotal * coupon.value) / 100
        : coupon.value;
    discount += Math.min(couponDiscount, coupon.maxDiscount || couponDiscount);
  }
  const deliveryFee = deliveryMethod === "collection" ? 0 : cart.deliveryFee;
  return {
    ...cart,
    orderDiscount: discount,
    deliveryFee,
    payable: Math.max(0, cart.subtotal - discount + deliveryFee),
  };
}

// Create a pending order transactionally in the memory model.
export function createOrder(user, data) {
  if (!calculateCart().items.length) {
    const e = new Error("Cart is empty");
    e.status = 422;
    throw e;
  }
  const quote = quoteCheckout(data);
  const order = {
    id: crypto.randomUUID(),
    number: createReference("EV"),
    customerId: user.id,
    items: quote.items.map((item) => ({
      productId: item.productId,
      name: item.product.name,
      variant: `${item.size || ""} ${item.colour || ""}`.trim(),
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
    })),
    subtotal: quote.subtotal,
    discount: quote.orderDiscount,
    deliveryFee: quote.deliveryFee,
    payable: quote.payable,
    status: "pending_payment",
    deliveryMethod: data.deliveryMethod || "delivery",
    address: data.address || null,
    notes: data.notes || "",
    createdAt: new Date().toISOString(),
    statusHistory: [
      {
        status: "pending_payment",
        timestamp: new Date().toISOString(),
        userId: user.id,
      },
    ],
  };
  store.orders.unshift(order);
  audit(user.id, "CREATE_ORDER", order.id, {
    number: order.number,
    payable: order.payable,
  });
  return order;
}
