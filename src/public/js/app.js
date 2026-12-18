// Create a transparent maroon cursor aura that follows pointer movement.
const cursorGlow = document.createElement("div");
cursorGlow.className = "cursor-glow";
document.body.appendChild(cursorGlow);
document.addEventListener("pointermove", (event) => {
  cursorGlow.style.left = `${event.clientX}px`;
  cursorGlow.style.top = `${event.clientY}px`;
});
document.addEventListener("pointerover", (event) => {
  if (event.target.closest("a, button, input, select, textarea"))
    cursorGlow.classList.add("active");
});
document.addEventListener("pointerout", (event) => {
  if (event.target.closest("a, button, input, select, textarea"))
    cursorGlow.classList.remove("active");
});

// Apply descriptive native titles to icon-only controls that lack one.
document
  .querySelectorAll("[aria-label]:not([title]), [aria-current]:not([title])")
  .forEach((element) => {
    element.title =
      element.getAttribute("aria-label") || element.textContent.trim();
  });

// Copy the welcome coupon code with accessible visual feedback.
document
  .getElementById("copy-code")
  ?.addEventListener("click", async (event) => {
    await navigator.clipboard?.writeText("WELCOME20");
    const button = event.currentTarget;
    button.textContent = "COPIED ✓";
  });

// Provide a global API helper for storefront interactions.
window.evidenceApi = {
  async request(url, options = {}) {
    const response = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.message || "Request failed");
    return payload.data;
  },

  // Update every cart badge from the server-authoritative quantity total.
  setCartCount(cart) {
    const count = (cart?.items || []).reduce((total, item) => {
      const quantity = Number(item.quantity);
      return total + (Number.isFinite(quantity) ? quantity : 0);
    }, 0);

    document.querySelectorAll("[data-cart-count]").forEach((badge) => {
      badge.textContent = String(count);
      badge
        .closest(".cart-button")
        ?.setAttribute("aria-label", `Shopping cart, ${count} items`);
    });
  },

  // Fetch the current cart and synchronize every visible cart badge.
  async refreshCartCount() {
    const response = await fetch("/api/v1/cart");
    if (response.status === 401) {
      this.setCartCount({ items: [] });
      return;
    }

    const payload = await response.json();
    if (!response.ok)
      throw new Error(payload.message || "Unable to retrieve cart");
    this.setCartCount(payload.data);
  },
};

// Synchronize the badge when the page loads.
window.evidenceApi.refreshCartCount().catch((error) => {
  console.error("Unable to update cart count:", error);
});

// Toggle the responsive navigation and update its accessibility state.
const hamburger = document.querySelector(".hamburger");
const mobileNavigation = document.querySelector(".primary-nav");
if (hamburger && mobileNavigation) {
  hamburger.addEventListener("click", () => {
    const isOpen = mobileNavigation.classList.toggle("is-open");
    hamburger.classList.toggle("is-open", isOpen);
    hamburger.setAttribute("aria-expanded", String(isOpen));
    hamburger.title = isOpen ? "Close navigation menu" : "Open navigation menu";
  });
  mobileNavigation.querySelectorAll("a").forEach((link) =>
    link.addEventListener("click", () => {
      mobileNavigation.classList.remove("is-open");
      hamburger.classList.remove("is-open");
      hamburger.setAttribute("aria-expanded", "false");
    }),
  );
}

// Allow each navigation item to reveal its mega menu on small touch screens.
document.querySelectorAll(".nav-item > .nav-link").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (window.matchMedia("(max-width: 1100px)").matches) {
      const item = link.closest(".nav-item");
      if (item?.querySelector(".mega-menu")) {
        event.preventDefault();
        item.classList.toggle("is-open");
      }
    }
  });
});

// Handle footer newsletter subscription feedback without reloading the page.
const footerNewsletterForm = document.getElementById("footer-newsletter-form");
footerNewsletterForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const message = document.getElementById("footer-newsletter-message");
  message.textContent = "Thank you — you have been added to our updates.";
  event.currentTarget.reset();
});
