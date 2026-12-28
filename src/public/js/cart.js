// Load and render the current server-side cart.
async function loadCart() {
  const response = await fetch("/api/v1/cart");
  if (response.status === 401) return location.assign("/login");
  const payload = await response.json();
  const cart = payload.data;
  window.evidenceApi?.setCartCount(cart);
  document.getElementById("cart-items").innerHTML = cart.items.length
    ? cart.items
        .map(
          (item) => `
    <article class="cart-item">
      <img src="${item.product.image}" alt="${item.product.name}">
      <div><h2>${item.product.name}</h2><p>₦${item.unitPrice.toLocaleString()}</p><div class="cart-item-controls"><input data-cart-id="${item.id}" type="number" min="1" value="${item.quantity}"><button type="button" class="remove-cart-item" data-remove-cart-id="${item.id}" aria-label="Remove ${item.product.name} from cart">Remove</button></div></div>
      <strong>₦${item.lineTotal.toLocaleString()}</strong>
    </article>`,
        )
        .join("")
    : "<p>Your cart is empty.</p>";
  document.getElementById("cart-summary").innerHTML =
    `<h2>Order summary</h2><div class="summary-row"><span>Subtotal</span><b>₦${cart.subtotal.toLocaleString()}</b></div><div class="summary-row"><span>Discount</span><b>-₦${cart.discount.toLocaleString()}</b></div><div class="summary-row"><span>Delivery</span><b>₦${cart.deliveryFee.toLocaleString()}</b></div><div class="summary-row summary-total"><span>Total</span><b>₦${cart.payable.toLocaleString()}</b></div><button onclick="location.assign('/checkout')">Proceed to Checkout</button>`;
}

// Remove one cart item through the server and refresh the authoritative cart.
async function removeCartItem(itemId, button) {
  const status = document.getElementById("cart-status");
  button.disabled = true;
  status.textContent = "Removing item...";
  const response = await fetch(`/api/v1/cart/items/${itemId}`, {
    method: "DELETE",
  });
  const payload = await response.json();
  if (!response.ok) {
    button.disabled = false;
    status.textContent = payload.message || "Unable to remove this item.";
    return;
  }
  status.textContent = "Item removed from your cart.";
  window.evidenceApi?.setCartCount(payload.data);
  await loadCart();
}

document
  .getElementById("cart-items")
  ?.addEventListener("change", async (event) => {
    const input = event.target.closest("input[data-cart-id]");
    if (!input) return;
    const response = await fetch(`/api/v1/cart/items/${input.dataset.cartId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity: input.value }),
    });
    const payload = await response.json();
    if (!response.ok) {
      alert(payload.message || "Unable to update cart quantity");
      return;
    }

    window.evidenceApi?.setCartCount(payload.data);
    await loadCart();
  });

document
  .getElementById("cart-items")
  ?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-remove-cart-id]");
    if (!button) return;
    removeCartItem(button.dataset.removeCartId, button);
  });
loadCart();
