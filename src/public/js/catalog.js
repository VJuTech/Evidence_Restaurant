// Load public catalog records and render external-asset product cards.
async function loadProducts() {
  const type = location.pathname.includes("clothing") ? "clothing" : "food";
  const search = document.getElementById("search")?.value || "";
  const sort = document.getElementById("sort")?.value || "";
  const size = document.getElementById("size")?.value || "";
  const query = new URLSearchParams({ search, sort, size });
  const response = await fetch(`/api/v1/products/${type}?${query}`);
  const payload = await response.json();
  const grid = document.getElementById("product-grid");
  grid.innerHTML = payload.data
    .map(
      (product) => `
    <article class="product-card">
      <a class="product-card-link" href="/products/${product.id}" title="View ${product.name} details">
        <img src="${product.image}" alt="${product.name}">
        <div class="product-info">
          <h2>${product.name}</h2>
          <p>${product.description}</p>
          <div class="price-row"><strong>₦${Number(product.discountPrice || product.price).toLocaleString()}</strong>${product.discountPrice ? `<del>₦${Number(product.price).toLocaleString()}</del>` : ""}</div>
        </div>
      </a>
      <button class="catalog-add-button" data-product="${product.id}" title="Add ${product.name} to cart">Add to Cart</button>
    </article>`,
    )
    .join("");
}

// Add a selected product to the server-side cart.
async function addToCart(id) {
  const response = await fetch("/api/v1/cart/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId: id, quantity: 1 }),
  });
  if (response.status === 401) return location.assign("/login");
  const payload = await response.json();
  if (!response.ok) alert(payload.message);
  else {
    try {
      await window.evidenceApi.refreshCartCount();
    } catch (error) {
      console.error("Unable to refresh cart count:", error);
    }
    alert("Added to cart");
  }
}

document.getElementById("search")?.addEventListener("input", loadProducts);
document.getElementById("sort")?.addEventListener("change", loadProducts);
document.getElementById("size")?.addEventListener("change", loadProducts);
document.getElementById("product-grid")?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-product]");
  if (button) {
    event.preventDefault();
    event.stopPropagation();
    addToCart(button.dataset.product);
  }
});
loadProducts();
