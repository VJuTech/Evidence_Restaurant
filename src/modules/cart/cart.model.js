import crypto from "crypto";
import { store } from "../store.js";

// Recalculate server-authoritative cart totals.
export function calculateCart() {
  let subtotal = 0;
  let discount = 0;
  const items = store.cart.items
    .map((item) => {
      const product = store.products.find((p) => p.id === item.productId);
      if (!product || !product.active || !product.available) return null;
      const price = Number(product.discountPrice || product.price);
      const regular = Number(product.price);
      subtotal += price * item.quantity;
      discount += Math.max(0, regular - price) * item.quantity;
      return {
        ...item,
        product,
        unitPrice: price,
        lineTotal: price * item.quantity,
      };
    })
    .filter(Boolean);
  return {
    items,
    subtotal,
    discount,
    deliveryFee: subtotal ? 1500 : 0,
    payable: subtotal + (subtotal ? 1500 : 0),
  };
}

// Add or increment a cart item and validate stock.
export function addCartItem({ productId, quantity = 1, size, colour }) {
  const product = store.products.find((p) => p.id === productId);
  if (!product || !product.active || !product.available) {
    const e = new Error("Product is unavailable");
    e.status = 409;
    throw e;
  }
  if (quantity > product.stock) {
    const e = new Error("Requested quantity exceeds stock");
    e.status = 409;
    throw e;
  }
  const existing = store.cart.items.find(
    (item) =>
      item.productId === productId &&
      item.size === size &&
      item.colour === colour,
  );
  if (existing)
    existing.quantity = Math.min(
      product.stock,
      existing.quantity + Number(quantity),
    );
  else
    store.cart.items.push({
      id: crypto.randomUUID(),
      productId,
      quantity: Number(quantity),
      size,
      colour,
    });
  return calculateCart();
}

// Update cart quantity or remove a line item.
export function updateCartItem(id, quantity) {
  const item = store.cart.items.find((line) => line.id === id);
  if (!item) return null;
  if (Number(quantity) <= 0)
    store.cart.items = store.cart.items.filter((line) => line.id !== id);
  else item.quantity = Number(quantity);
  return calculateCart();
}
