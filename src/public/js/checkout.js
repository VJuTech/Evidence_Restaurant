// Calculate and display an authoritative checkout quote.
async function quote() {
  const form = document.getElementById("checkout-form");
  const body = Object.fromEntries(new FormData(form));
  const response = await fetch("/api/v1/checkout/quote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    document.getElementById("checkout-summary").innerHTML =
      "<h2>Payment summary</h2><p>Unable to calculate your order total.</p>";
    return;
  }
  const cart = (await response.json()).data;
  document.getElementById("checkout-summary").innerHTML =
    `<h2>Payment summary</h2><div class="summary-row"><span>Items</span><b>₦${cart.subtotal.toLocaleString()}</b></div><div class="summary-row"><span>Discount</span><b>-₦${cart.orderDiscount.toLocaleString()}</b></div><div class="summary-row"><span>Delivery</span><b>₦${cart.deliveryFee.toLocaleString()}</b></div><div class="summary-row summary-total"><span>Payable</span><b>₦${cart.payable.toLocaleString()}</b></div><button id="place-order">Place Order</button>`;
}

// Create the order and initialize the payment attempt.
async function placeOrder() {
  const form = document.getElementById("checkout-form");
  if (!form.reportValidity()) return;
  const body = Object.fromEntries(
    new FormData(form),
  );
  const placeOrderButton = document.getElementById("place-order");
  placeOrderButton.disabled = true;
  const orderResponse = await fetch("/api/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const orderPayload = await orderResponse.json();
  if (!orderResponse.ok) {
    placeOrderButton.disabled = false;
    return alert(orderPayload.message);
  }
  const paymentResponse = await fetch("/api/v1/payments/initialize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId: orderPayload.data.id }),
  });
  const paymentPayload = await paymentResponse.json();
  if (!paymentResponse.ok) {
    placeOrderButton.disabled = false;
    return alert(paymentPayload.message);
  }
  placeOrderButton.textContent = "Opening payment page...";
  location.assign(`/payment/${paymentPayload.data.id}`);
}
document.getElementById("checkout-form")?.addEventListener("change", quote);
document
  .getElementById("checkout-summary")
  ?.addEventListener("click", (event) => {
    if (event.target.id === "place-order") placeOrder();
  });
quote();
