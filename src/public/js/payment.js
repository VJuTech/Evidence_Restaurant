// Copy the Moni Point account number and report the browser result.
async function copyAccountNumber() {
  const button = document.getElementById("copy-account-number");
  const status = document.getElementById("copy-status");
  if (!button || !status) return;
  try {
    if (!navigator.clipboard) throw new Error("Clipboard unavailable");
    await navigator.clipboard.writeText(button.dataset.accountNumber);
    status.textContent = "Account number copied.";
    window.alert("Account number copied.");
  } catch {
    status.textContent =
      "Unable to copy automatically. Please copy the account number manually.";
  }
}

// Submit the customer's claim and finish the checkout flow.
async function confirmPayment() {
  const button = document.getElementById("confirm-payment");
  const status = document.getElementById("payment-confirmation-status");
  button.disabled = true;
  status.textContent = "Submitting your payment...";
  const response = await fetch(
    `/api/v1/payments/${button.dataset.paymentId}/customer-confirm`,
    { method: "POST" },
  );
  const payload = await response.json();
  if (!response.ok) {
    button.disabled = false;
    status.textContent = payload.message || "Unable to submit payment.";
    return;
  }
  status.textContent =
    "Payment submitted for verification. Redirecting to your account...";
  setTimeout(() => location.assign("/dashboard"), 1200);
}

document
  .getElementById("copy-account-number")
  ?.addEventListener("click", copyAccountNumber);
document
  .getElementById("confirm-payment")
  ?.addEventListener("click", confirmPayment);
