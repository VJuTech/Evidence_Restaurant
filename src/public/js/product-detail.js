// Escape dynamic product text before rendering it into the detail page.
function escapeDetailHtml(value = "") {
  return String(value).replace(
    /[&<>'"]/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "'": "&#39;",
        '"': "&quot;",
      })[character],
  );
}

// Load the selected product through the existing public product API.
async function loadProductDetail() {
  const page = document.querySelector(".product-detail-page");
  const content = document.getElementById("product-detail-content");
  const productId = page.dataset.productId;

  try {
    const response = await fetch(`/api/v1/products/${productId}`);
    const payload = await response.json();

    if (!response.ok) {
      content.innerHTML =
        '<p class="loading-detail">Product is unavailable.</p>';
      return;
    }

    const product = payload.data;
    const sellPrice = Number(product.discountPrice || product.price);
    const regularPrice = Number(product.price);
    const sizes = product.sizes || [];
    const colours = product.colours || [];

    document.getElementById("back-to-catalog").href =
      product.type === "clothing" ? "/clothing" : "/menu";
    document.title = `${product.name} | Evidence Restaurant`;

    content.innerHTML = `
      <article class="detail-grid">
        <div class="detail-image-panel">
          <img src="${escapeDetailHtml(product.image)}" alt="${escapeDetailHtml(product.name)}">
        </div>

        <div class="detail-info">
          <p class="detail-category">${escapeDetailHtml(product.type)} ${product.categoryId ? "• Evidence collection" : ""}</p>
          <h1>${escapeDetailHtml(product.name)}</h1>
          <p class="detail-description">${escapeDetailHtml(product.description)}</p>

          <div class="detail-price">
            <strong>₦${sellPrice.toLocaleString()}</strong>
            ${product.discountPrice ? `<del>₦${regularPrice.toLocaleString()}</del>` : ""}
          </div>

          <p class="detail-stock">${product.available && product.stock > 0 ? `${product.stock} available` : "Currently unavailable"}</p>

          ${
            sizes.length
              ? `
            <div class="variant-group">
              <label for="detail-size">Available size</label>
              <select id="detail-size" name="size">
                <option value="">Choose a size</option>
                ${sizes.map((size) => `<option value="${escapeDetailHtml(size)}">${escapeDetailHtml(size)}</option>`).join("")}
              </select>
            </div>
          `
              : ""
          }

          ${
            colours.length
              ? `
            <div class="variant-group">
              <label for="detail-colour">Available colour</label>
              <select id="detail-colour" name="colour">
                <option value="">Choose a colour</option>
                ${colours.map((colour) => `<option value="${escapeDetailHtml(colour)}">${escapeDetailHtml(colour)}</option>`).join("")}
              </select>
            </div>
          `
              : ""
          }

          <div class="purchase-row">
            <div class="quantity-control" aria-label="Quantity selector">
              <button id="quantity-minus" type="button" title="Decrease quantity" aria-label="Decrease quantity">−</button>
              <input id="detail-quantity" type="number" min="1" max="${product.stock}" value="1" aria-label="Quantity">
              <button id="quantity-plus" type="button" title="Increase quantity" aria-label="Increase quantity">+</button>
            </div>

            <button id="detail-add-cart" class="detail-add-button" type="button" data-product="${product.id}" ${product.available && product.stock > 0 ? "" : "disabled"}>
              Add to Cart
            </button>
          </div>

          <p id="detail-message" class="detail-message" role="status"></p>
        </div>
      </article>
    `;

    bindDetailControls(product);
  } catch (error) {
    content.innerHTML =
      '<p class="loading-detail">Product details could not be loaded.</p>';
  }
}

// Bind quantity, variant and cart controls after product markup is rendered.
function bindDetailControls(product) {
  const quantityInput = document.getElementById("detail-quantity");
  const minusButton = document.getElementById("quantity-minus");
  const plusButton = document.getElementById("quantity-plus");
  const addButton = document.getElementById("detail-add-cart");
  const message = document.getElementById("detail-message");

  minusButton?.addEventListener("click", () => {
    quantityInput.value = Math.max(1, Number(quantityInput.value) - 1);
  });

  plusButton?.addEventListener("click", () => {
    quantityInput.value = Math.min(
      Number(product.stock),
      Number(quantityInput.value) + 1,
    );
  });

  addButton?.addEventListener("click", async () => {
    const size = document.getElementById("detail-size")?.value;
    const colour = document.getElementById("detail-colour")?.value;

    if (product.type === "clothing" && product.sizes?.length && !size) {
      message.textContent = "Please select an available size.";
      return;
    }

    if (product.type === "clothing" && product.colours?.length && !colour) {
      message.textContent = "Please select an available colour.";
      return;
    }

    const response = await fetch("/api/v1/cart/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: product.id,
        quantity: Number(quantityInput.value),
        size,
        colour,
      }),
    });

    if (response.status === 401) {
      location.assign("/login");
      return;
    }

    const payload = await response.json();

    if (!response.ok) {
      message.textContent = payload.message || "Unable to add this product.";
      return;
    }

    try {
      await window.evidenceApi.refreshCartCount();
    } catch (error) {
      console.error("Unable to refresh cart count:", error);
    }
    message.textContent = `${product.name} added to cart.`;
  });
}

loadProductDetail();
