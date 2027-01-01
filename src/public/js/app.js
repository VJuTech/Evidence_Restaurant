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

// Crossfade the landing-page background images at a calm, readable interval.
const landingSlideshow = document.querySelector(".landing-slideshow");
if (landingSlideshow) {
  const slides = Array.from(
    landingSlideshow.querySelectorAll(".landing-slideshow__image"),
  );
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (slides.length > 1 && !prefersReducedMotion) {
    let activeIndex = 0;
    window.setInterval(() => {
      const nextIndex = (activeIndex + 1) % slides.length;
      slides[activeIndex].classList.remove("is-active");
      slides[nextIndex].classList.add("is-active");
      activeIndex = nextIndex;
    }, 6000);
  }
}

// Synchronize navigation way-finding when the home-page offers hash changes.
function updateHashWayfinding() {
  const primaryNav = document.querySelector(".primary-nav");
  const navLinks = document.querySelectorAll(
    ".primary-nav .nav-link[data-nav-section]",
  );
  if (!primaryNav || !navLinks.length) return;

  const hashSection =
    location.pathname === "/" && location.hash === "#offers"
      ? "offers"
      : null;
  const activeSection =
    hashSection || primaryNav.dataset.currentNavSection || "home";

  navLinks.forEach((link) => {
    const isActive = link.dataset.navSection === activeSection;
    link.classList.toggle("active", isActive);
    if (isActive) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

updateHashWayfinding();
window.addEventListener("hashchange", updateHashWayfinding);

// Open the header search dialog and return focus to its trigger when closed.
const searchTrigger = document.querySelector(".search-button");
const searchDialog = document.getElementById("header-search-dialog");
const searchClose = searchDialog?.querySelector(".search-dialog__close");
const searchForm = document.getElementById("header-search-form");
const searchInput = document.getElementById("header-search-input");
const searchStatus = document.getElementById("header-search-status");
const searchResults = document.getElementById("header-search-results");

if (searchTrigger && searchDialog && searchClose && searchForm && searchInput) {
  searchTrigger.addEventListener("click", () => {
    searchDialog.showModal();
    searchInput.focus();
  });

  searchClose.addEventListener("click", () => searchDialog.close());
  searchDialog.addEventListener("close", () => searchTrigger.focus());
  searchDialog.addEventListener("click", (event) => {
    if (event.target === searchDialog) searchDialog.close();
  });

  // Render a product as a safe, keyboard-accessible search result.
  const renderSearchResult = (product) => {
    const link = document.createElement("a");
    link.className = "search-result";
    link.href = `/products/${product.id}`;
    link.title = `View ${product.name}`;

    const image = document.createElement("img");
    image.src = product.image;
    image.alt = "";
    image.decoding = "async";

    const details = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = product.name;
    const description = document.createElement("span");
    description.textContent = product.description;
    details.append(name, description);

    const price = document.createElement("b");
    price.textContent = `₦${Number(
      product.discountPrice || product.price,
    ).toLocaleString()}`;

    link.append(image, details, price);
    return link;
  };

  // Query the complete active collection and render matching products.
  const runHeaderSearch = async (query) => {
    const normalizedQuery = query.trim();
    if (!normalizedQuery) {
      searchStatus.textContent =
        "Type a name or description to search the complete collection.";
      searchResults.replaceChildren();
      return;
    }

    searchStatus.textContent = "Searching...";
    searchResults.replaceChildren();
    try {
      const response = await fetch(
        `/api/v1/products?search=${encodeURIComponent(normalizedQuery)}`,
      );
      const payload = await response.json();
      if (!response.ok)
        throw new Error(payload.message || "Unable to search products");

      const matches = payload.data || [];
      searchStatus.textContent = `${matches.length} ${
        matches.length === 1 ? "result" : "results"
      } found`;
      matches.forEach((product) =>
        searchResults.appendChild(renderSearchResult(product)),
      );
    } catch (error) {
      searchStatus.textContent = "Search is temporarily unavailable.";
      console.error("Unable to complete header search:", error);
    }
  };

  let searchTimer;
  searchInput.addEventListener("input", () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(
      () => runHeaderSearch(searchInput.value),
      350,
    );
  });
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    window.clearTimeout(searchTimer);
    runHeaderSearch(searchInput.value);
  });
}

// Shuffle product entries so each slideshow uses a random, non-repeating deck.
function createRandomDeck(products) {
  const deck = [...products];
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[randomIndex]] = [deck[randomIndex], deck[index]];
  }
  return deck;
}

// Preload an image before it is added to the visible crossfade.
function preloadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(url);
    image.onerror = () => reject(new Error(`Unable to load image: ${url}`));
    image.src = url;
  });
}

// Load and crossfade a randomized set of complete-menu product images.
async function initializeFeatureSlideshow(container) {
  try {
    const response = await fetch(container.dataset.featureSlideshow);
    const payload = await response.json();
    if (!response.ok)
      throw new Error(payload.message || "Unable to retrieve feature images");

    const products = payload.data.filter(
      (product) =>
        typeof product.name === "string" &&
        typeof product.image === "string" &&
        product.image.length,
    );
    if (!products.length) throw new Error("No feature images are available");

    const loadedProducts = await Promise.allSettled(
      products.map(async (product) => ({
        ...product,
        image: await preloadImage(product.image),
      })),
    );
    const availableProducts = loadedProducts
      .filter((result) => result.status === "fulfilled")
      .map((result) => result.value);
    loadedProducts.forEach((result) => {
      if (result.status === "rejected")
        console.error(result.reason.message);
    });
    if (!availableProducts.length)
      throw new Error("No feature images could be loaded");

    const isHeroSlideshow = container.classList.contains("hero-dish");
    const slides = availableProducts.map((product) => {
      const image = document.createElement("img");
      image.className = "feature-card-slideshow__image";
      if (isHeroSlideshow) image.classList.add("hero-dish__image");
      image.src = product.image;
      image.alt = "";
      image.decoding = "async";
      container.appendChild(image);
      return image;
    });

    let deck = createRandomDeck(availableProducts);
    let previousProduct = deck.shift();
    let activeIndex = availableProducts.indexOf(previousProduct);
    const mealName = container.querySelector(".hero-dish__name");
    slides[activeIndex].classList.add("is-active");
    if (mealName) {
      mealName.textContent = previousProduct.name;
      container.setAttribute(
        "aria-label",
        `Featured meal: ${previousProduct.name}`,
      );
    }

    if (slides.length < 2) return;

    window.setInterval(() => {
      if (!deck.length) {
        deck = createRandomDeck(availableProducts);
        if (deck[0] === previousProduct) deck.push(deck.shift());
      }

      const nextProduct = deck.shift();
      const nextIndex = availableProducts.indexOf(nextProduct);
      slides[activeIndex].classList.remove("is-active");
      slides[nextIndex].classList.add("is-active");
      activeIndex = nextIndex;
      previousProduct = nextProduct;
      if (mealName) {
        mealName.textContent = nextProduct.name;
        container.setAttribute(
          "aria-label",
          `Featured meal: ${nextProduct.name}`,
        );
      }
    }, 5500);
  } catch (error) {
    console.error("Unable to initialize feature slideshow:", error);
  }
}

// Start independent randomized slideshows for food and clothing cards.
document
  .querySelectorAll("[data-feature-slideshow]")
  .forEach(initializeFeatureSlideshow);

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
