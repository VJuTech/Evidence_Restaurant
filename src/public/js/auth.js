// Submit login or registration credentials to the authentication API.
async function submitAuth(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const mode = form.id === "login-form" ? "login" : "register";
  const body = Object.fromEntries(new FormData(form));
  const response = await fetch(`/api/v1/auth/${mode}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json();
  if (!response.ok)
    document.getElementById("auth-message").textContent = payload.message;
  else
    location.assign(
      mode === "register"
        ? "/"
        : payload.data.role === "super_admin"
          ? "/dashboard"
          : "/",
    );
}
document.getElementById("login-form")?.addEventListener("submit", submitAuth);
document
  .getElementById("register-form")
  ?.addEventListener("submit", submitAuth);
