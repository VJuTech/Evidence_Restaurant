import { addCartItem, calculateCart, updateCartItem } from "./cart.model.js";
import { store } from "../store.js";

// Return the customer's combined cart.
export function getCart(req, res) {
  res.json({
    success: true,
    message: "Cart retrieved successfully",
    data: calculateCart(),
  });
}

// Add an item to the combined food and clothing cart.
export function addItem(req, res) {
  res.status(201).json({
    success: true,
    message: "Item added to cart",
    data: addCartItem(req.body),
  });
}

// Update or remove a cart item.
export function updateItem(req, res) {
  const cart = updateCartItem(req.params.id, req.body.quantity);
  if (!cart)
    return res.status(404).json({
      success: false,
      message: "Cart item not found",
      error: { code: "CART_ITEM_NOT_FOUND" },
    });
  res.json({ success: true, message: "Cart updated successfully", data: cart });
}

// Remove a cart item.
export function removeItem(req, res) {
  const cart = updateCartItem(req.params.id, 0);
  if (!cart)
    return res.status(404).json({
      success: false,
      message: "Cart item not found",
      error: { code: "CART_ITEM_NOT_FOUND" },
    });
  res.json({ success: true, message: "Cart item removed", data: cart });
}

// Clear the customer's cart.
export function clearCart(req, res) {
  store.cart.items = [];
  res.json({ success: true, message: "Cart cleared", data: calculateCart() });
}
