// Escape dynamic text before adding it to dashboard HTML.
function escapeHtml(value = "") {
  return String(value).replace(
    /[&<>'"]/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[
        character
      ],
  );
}

// Make an authenticated JSON API request and return its response data.
async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message || "Request failed");
  return payload.data;
}

// Upload product form data as multipart because images cannot be sent as JSON.
async function uploadProduct(path, formData, method = "POST") {
  const response = await fetch(path, { method, body: formData });
  const payload = await response.json();
  if (!response.ok)
    throw new Error(payload.message || "Product image upload failed");
  return payload.data;
}

// Open a modal and populate a form from field configuration.
function openDialog(title, fields, submitHandler) {
  const dialog = document.getElementById("admin-dialog");
  document.getElementById("dialog-title").textContent = title;
  document.getElementById("dialog-fields").innerHTML = fields
    .map((field) => {
      if (field.type === "textarea")
        return `<label>${escapeHtml(field.label)}<textarea name="${field.name}" ${field.required ? "required" : ""}>${escapeHtml(field.value || "")}</textarea></label>`;
      const accept =
        field.type === "file" ? 'accept="image/jpeg,image/png,image/webp"' : "";
      const value =
        field.type !== "file" && field.value !== undefined
          ? `value="${escapeHtml(field.value)}"`
          : "";
      return `<label>${escapeHtml(field.label)}<input name="${field.name}" type="${field.type || "text"}" ${accept} ${field.required ? "required" : ""} ${value}></label>`;
    })
    .join("");
  dialog.showModal();
  document.getElementById("admin-form").onsubmit = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    await submitHandler(
      event.currentTarget.querySelector('input[type="file"]')
        ? formData
        : Object.fromEntries(formData),
    );
    dialog.close();
  };
}

// Switch dashboard sections and update navigation state.
document.querySelectorAll(".admin-nav-item").forEach((button) =>
  button.addEventListener("click", () => {
    document
      .querySelectorAll(".admin-nav-item")
      .forEach((item) => item.classList.remove("active"));
    document
      .querySelectorAll(".admin-tab")
      .forEach((tab) => tab.classList.remove("active"));
    button.classList.add("active");
    document
      .getElementById(`${button.dataset.tab}-tab`)
      ?.classList.add("active");
  }),
);

// Close the shared administration dialog.
document
  .getElementById("dialog-close")
  ?.addEventListener("click", () =>
    document.getElementById("admin-dialog").close(),
  );
document
  .getElementById("dialog-cancel")
  ?.addEventListener("click", () =>
    document.getElementById("admin-dialog").close(),
  );

// Load the super-administrator overview and all management collections.
async function loadDashboard() {
  const dashboardResponse = await fetch("/api/v1/admin/dashboard");
  if (dashboardResponse.status === 401) return location.assign("/login");
  if (dashboardResponse.status === 403) {
    const fallback = document.getElementById("customer-fallback");
    fallback.hidden = false;
    fallback.textContent =
      "This workspace is available to authorized Evidence staff. Customer orders are available from the storefront account area.";
    document.querySelectorAll(".admin-nav-item").forEach((item) => {
      if (item.dataset.tab !== "overview") item.hidden = true;
    });
    const orders = await api("/api/v1/orders");
    document.getElementById("metrics").innerHTML =
      `<article class="metric"><span>My Orders</span><strong>${orders.length}</strong></article>`;
    document.getElementById("recent-orders").innerHTML =
      orders
        .map(
          (order) =>
            `<div class="order-row"><b>${escapeHtml(order.number)}</b><span>₦${Number(order.payable).toLocaleString()}</span><span>${escapeHtml(order.status)}</span></div>`,
        )
        .join("") || "<p>No orders yet.</p>";
    return;
  }

  const data = await dashboardResponse.json();
  const summary = data.data;
  document.getElementById("metrics").innerHTML =
    `<article class="metric"><span>Total Sales</span><strong>₦${Number(summary.totalSales).toLocaleString()}</strong></article><article class="metric"><span>Total Orders</span><strong>${summary.totalOrders}</strong></article><article class="metric"><span>Pending</span><strong>${summary.pendingOrders}</strong></article><article class="metric"><span>Completed</span><strong>${summary.completedOrders}</strong></article>`;
  document.getElementById("stock").innerHTML =
    summary.lowStock
      .map(
        (product) =>
          `<div class="stock-row"><span>${escapeHtml(product.name)}</span><b>${product.stock}</b></div>`,
      )
      .join("") || "<p>No low-stock items.</p>";

  const [
    products,
    orders,
    payments,
    users,
    inventory,
    promotions,
    delivery,
    messages,
    audit,
  ] = await Promise.all([
    api("/api/v1/products"),
    api("/api/v1/admin/orders"),
    api("/api/v1/admin/payments"),
    api("/api/v1/admin/users"),
    api("/api/v1/admin/inventory"),
    api("/api/v1/admin/dashboard"),
    api("/api/v1/admin/deliveries"),
    api("/api/v1/admin/messages"),
    api("/api/v1/admin/audit-logs"),
  ]);

  document.getElementById("recent-orders").innerHTML = renderOrders(
    orders.slice(0, 8),
  );
  document.getElementById("order-manager").innerHTML = renderOrders(orders);
  document.getElementById("product-manager").innerHTML =
    products
      .map(
        (product) =>
          `<article class="record-card"><img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}"><div><b>${escapeHtml(product.name)}</b><p>${escapeHtml(product.type)} • Stock ${product.stock}</p><strong>₦${Number(product.discountPrice || product.price).toLocaleString()}</strong></div><div class="card-actions"><button data-edit-product="${product.id}" title="Edit ${escapeHtml(product.name)}">Edit</button><button data-status-product="${product.id}" title="Publish or archive ${escapeHtml(product.name)}">${product.active ? "Archive" : "Publish"}</button></div></article>`,
      )
      .join("") || "<p>No products yet.</p>";
  document.getElementById("inventory-manager").innerHTML = inventory.products
    .map(
      (product) =>
        `<article class="record-card inventory-card"><div><b>${escapeHtml(product.name)}</b><p>Available ${product.stock} • Reserved ${product.reserved} • Sold ${product.sold}</p></div><button data-inventory-product="${product.id}" title="Adjust stock for ${escapeHtml(product.name)}">Adjust Stock</button></article>`,
    )
    .join("");
  document.getElementById("payment-manager").innerHTML =
    renderPayments(payments);
  document.getElementById("customer-manager").innerHTML = renderUsers(users);
  document.getElementById("promotion-manager").innerHTML =
    (promotions.activePromotions || [])
      .map(
        (coupon) =>
          `<article class="record-card"><div><b>${escapeHtml(coupon.code)}</b><p>${coupon.type} • ${coupon.value}${coupon.type === "percentage" ? "%" : " NGN"} • Limit ${coupon.limit}</p></div></article>`,
      )
      .join("") || "<p>No promotions configured.</p>";
  document.getElementById("delivery-manager").innerHTML =
    `<article class="record-card"><div><b>Delivery Zones</b>${delivery.zones.map((zone) => `<p>${escapeHtml(zone.name)} — ₦${Number(zone.fee).toLocaleString()}</p>`).join("")}</div></article><article class="record-card"><div><b>Assignments</b><p>${delivery.assignments.length} current assignments</p></div></article>`;
  document.getElementById("message-manager").innerHTML =
    messages
      .map(
        (message) =>
          `<article class="record-card"><div><b>${escapeHtml(message.subject)}</b><p>${escapeHtml(message.body)}</p><small>${message.recipients.length} recipient(s)</small></div></article>`,
      )
      .join("") || "<p>No sent messages.</p>";
  document.getElementById("audit-manager").innerHTML =
    `<table><thead><tr><th>Action</th><th>Resource</th><th>User</th><th>Time</th></tr></thead><tbody>${audit.map((log) => `<tr><td>${escapeHtml(log.action)}</td><td>${escapeHtml(log.resource)}</td><td>${escapeHtml(log.userId)}</td><td>${escapeHtml(log.timestamp)}</td></tr>`).join("")}</tbody></table>`;
}

// Render order records with secure status controls.
function renderOrders(orders) {
  return `<table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Action</th></tr></thead><tbody>${orders.map((order) => `<tr><td>${escapeHtml(order.number)}</td><td>${escapeHtml(order.customerId)}</td><td>₦${Number(order.payable).toLocaleString()}</td><td><span class="status-badge">${escapeHtml(order.status)}</span></td><td><select data-order-status="${order.id}" title="Update order status">${["pending_payment", "paid", "confirmed", "processing", "ready_for_dispatch", "assigned", "out_for_delivery", "delivered", "completed", "cancelled", "refund_pending", "refunded", "delivery_failed"].map((status) => `<option ${order.status === status ? "selected" : ""}>${status}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table>`;
}

// Render payment records with confirm and refund controls.
function renderPayments(payments) {
  return `<table><thead><tr><th>Reference</th><th>Amount</th><th>Status</th><th>Provider</th><th>Action</th></tr></thead><tbody>${payments.map((payment) => `<tr><td>${escapeHtml(payment.reference)}</td><td>₦${Number(payment.amount).toLocaleString()}</td><td><span class="status-badge">${escapeHtml(payment.status)}</span></td><td>${escapeHtml(payment.provider)}</td><td><button data-confirm-payment="${payment.id}" title="Confirm transaction">Confirm</button> <button data-refund-payment="${payment.id}" title="Record refund">Refund</button></td></tr>`).join("")}</tbody></table>`;
}

// Render registered accounts with activation controls.
function renderUsers(users) {
  return `<table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead><tbody>${users.map((user) => `<tr><td>${escapeHtml(user.name)}</td><td>${escapeHtml(user.email)}</td><td>${escapeHtml(user.role)}</td><td>${escapeHtml(user.status)}</td><td><select data-user-status="${user.id}" title="Update account status"><option ${user.status === "active" ? "selected" : ""}>active</option><option ${user.status === "suspended" ? "selected" : ""}>suspended</option><option ${user.status === "inactive" ? "selected" : ""}>inactive</option></select></td></tr>`).join("")}</tbody></table>`;
}

// Open a product publishing or editing form.
document.getElementById("new-product-button")?.addEventListener("click", () =>
  openDialog(
    "Publish Product",
    [
      { name: "name", label: "Product name", required: true },
      {
        name: "description",
        label: "Description",
        type: "textarea",
        required: true,
      },
      { name: "type", label: "Type (food or clothing)", required: true },
      {
        name: "categoryId",
        label: "Category ID",
        value: "cat-food",
        required: true,
      },
      { name: "price", label: "Regular price", required: true },
      { name: "discountPrice", label: "Discounted price" },
      { name: "image", label: "Product image", type: "file", required: true },
      { name: "stock", label: "Stock quantity", required: true },
      { name: "sizes", label: "Sizes (comma separated)" },
      { name: "colours", label: "Colours (comma separated)" },
    ],
    async (body) => {
      await uploadProduct("/api/v1/admin/products", body, "POST");
      location.reload();
    },
  ),
);

// Open staff account creation form.
document.getElementById("new-staff-button")?.addEventListener("click", () =>
  openDialog(
    "Create Staff Account",
    [
      { name: "name", label: "Full name", required: true },
      { name: "email", label: "Email", required: true },
      { name: "phone", label: "Phone" },
      { name: "password", label: "Temporary password", required: true },
      { name: "role", label: "Role", required: true },
    ],
    async (body) => {
      await api("/api/v1/admin/staff", {
        method: "POST",
        body: JSON.stringify(body),
      });
      location.reload();
    },
  ),
);

// Open promotion creation form.
document.getElementById("new-promotion-button")?.addEventListener("click", () =>
  openDialog(
    "Create Promotion",
    [
      { name: "code", label: "Coupon code", required: true },
      { name: "type", label: "Type (percentage or fixed)", required: true },
      { name: "value", label: "Discount value", required: true },
      { name: "maxDiscount", label: "Maximum discount" },
      { name: "minimum", label: "Minimum purchase" },
      { name: "limit", label: "Usage limit" },
    ],
    async (body) => {
      await api("/api/v1/admin/promotions", {
        method: "POST",
        body: JSON.stringify(body),
      });
      location.reload();
    },
  ),
);

// Open delivery zone creation form.
document.getElementById("new-zone-button")?.addEventListener("click", () =>
  openDialog(
    "Create Delivery Zone",
    [
      { name: "name", label: "Zone name", required: true },
      { name: "fee", label: "Delivery fee", required: true },
    ],
    async (body) => {
      await api("/api/v1/admin/delivery-zones", {
        method: "POST",
        body: JSON.stringify(body),
      });
      location.reload();
    },
  ),
);

// Open registered-user message composition form.
document.getElementById("new-message-button")?.addEventListener("click", () =>
  openDialog(
    "Send Customer Message",
    [
      { name: "subject", label: "Subject", required: true },
      { name: "body", label: "Message", type: "textarea", required: true },
      {
        name: "audience",
        label: "Audience (all or selected)",
        value: "all",
        required: true,
      },
    ],
    async (body) => {
      await api("/api/v1/admin/messages/send", {
        method: "POST",
        body: JSON.stringify(body),
      });
      location.reload();
    },
  ),
);

// Delegate status, stock, payment and product actions.
document.addEventListener("change", async (event) => {
  if (event.target.dataset.orderStatus)
    await api(
      `/api/v1/admin/orders/${event.target.dataset.orderStatus}/status`,
      { method: "PATCH", body: JSON.stringify({ status: event.target.value }) },
    );
  if (event.target.dataset.userStatus)
    await api(`/api/v1/admin/users/${event.target.dataset.userStatus}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: event.target.value }),
    });
});

document.addEventListener("click", async (event) => {
  if (event.target.dataset.confirmPayment)
    await api(
      `/api/v1/admin/payments/${event.target.dataset.confirmPayment}/confirm`,
      { method: "PATCH", body: JSON.stringify({ status: "successful" }) },
    );
  if (event.target.dataset.refundPayment)
    await api(
      `/api/v1/admin/payments/${event.target.dataset.refundPayment}/refund`,
      {
        method: "PATCH",
        body: JSON.stringify({ reason: "Administrative refund" }),
      },
    );
  if (event.target.dataset.statusProduct) {
    const productId = event.target.dataset.statusProduct;
    await api(`/api/v1/admin/products/${productId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ active: event.target.textContent === "Publish" }),
    });
    location.reload();
  }
  if (event.target.dataset.inventoryProduct) {
    const productId = event.target.dataset.inventoryProduct;
    openDialog(
      "Adjust Inventory",
      [
        { name: "stock", label: "Available stock quantity", required: true },
        { name: "reason", label: "Adjustment reason", required: true },
      ],
      async (body) => {
        await api(`/api/v1/admin/inventory/${productId}/adjust`, {
          method: "PATCH",
          body: JSON.stringify(body),
        });
        location.reload();
      },
    );
  }
  if (event.target.dataset.editProduct) {
    const productId = event.target.dataset.editProduct;
    const product = await api(`/api/v1/products/${productId}`);
    openDialog(
      "Edit Product",
      [
        {
          name: "name",
          label: "Product name",
          value: product.name,
          required: true,
        },
        {
          name: "description",
          label: "Description",
          type: "textarea",
          value: product.description,
          required: true,
        },
        { name: "type", label: "Type", value: product.type, required: true },
        {
          name: "categoryId",
          label: "Category ID",
          value: product.categoryId,
          required: true,
        },
        {
          name: "price",
          label: "Regular price",
          value: product.price,
          required: true,
        },
        {
          name: "discountPrice",
          label: "Discounted price",
          value: product.discountPrice || "",
        },
        { name: "image", label: "Replace product image", type: "file" },
        {
          name: "stock",
          label: "Stock quantity",
          value: product.stock,
          required: true,
        },
        {
          name: "sizes",
          label: "Sizes",
          value: (product.sizes || []).join(", "),
        },
        {
          name: "colours",
          label: "Colours",
          value: (product.colours || []).join(", "),
        },
      ],
      async (body) => {
        await uploadProduct(
          `/api/v1/admin/products/${productId}`,
          body,
          "PATCH",
        );
        location.reload();
      },
    );
  }
  if (
    event.target.dataset.confirmPayment ||
    event.target.dataset.refundPayment ||
    event.target.dataset.statusProduct
  )
    setTimeout(() => location.reload(), 100);
});

// Toggle the mobile administration sidebar.
const adminMenuToggle = document.querySelector(".admin-menu-toggle");
const adminSidebar = document.querySelector(".dashboard .sidebar");
adminMenuToggle?.addEventListener("click", () => {
  const isOpen = adminSidebar.classList.toggle("is-open");
  adminMenuToggle.setAttribute("aria-expanded", String(isOpen));
  adminMenuToggle.title = isOpen ? "Close admin menu" : "Open admin menu";
});
document.querySelectorAll(".admin-nav-item").forEach((button) =>
  button.addEventListener("click", () => {
    adminSidebar?.classList.remove("is-open");
    adminMenuToggle?.setAttribute("aria-expanded", "false");
  }),
);

loadDashboard();
