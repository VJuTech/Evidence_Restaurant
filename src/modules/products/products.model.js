import crypto from "crypto";
import { store } from "../store.js";

// Filter products for public browsing and backend validation.
export function listProducts({
  type,
  category,
  search,
  discounted,
  min,
  max,
  size,
  colour,
  sort,
} = {}) {
  let items = store.products.filter((p) => p.active && p.available);
  if (type) items = items.filter((p) => p.type === type);
  if (category) items = items.filter((p) => p.categoryId === category);
  if (search)
    items = items.filter((p) =>
      `${p.name} ${p.description}`.toLowerCase().includes(search.toLowerCase()),
    );
  if (discounted === "true") items = items.filter((p) => p.discountPrice);
  if (min)
    items = items.filter(
      (p) => Number(p.discountPrice || p.price) >= Number(min),
    );
  if (max)
    items = items.filter(
      (p) => Number(p.discountPrice || p.price) <= Number(max),
    );
  if (size) items = items.filter((p) => p.sizes?.includes(size));
  if (colour) items = items.filter((p) => p.colours?.includes(colour));
  if (sort === "price-low")
    items.sort(
      (a, b) =>
        Number(a.discountPrice || a.price) - Number(b.discountPrice || b.price),
    );
  if (sort === "price-high")
    items.sort(
      (a, b) =>
        Number(b.discountPrice || b.price) - Number(a.discountPrice || a.price),
    );
  return items;
}

// Retrieve one active product by identifier.
export function findProduct(id) {
  return store.products.find((p) => p.id === id);
}

// Create or update an archived-safe product record.
export function saveProduct(data, id) {
  if (id) {
    const index = store.products.findIndex((p) => p.id === id);
    if (index < 0) return null;
    store.products[index] = { ...store.products[index], ...data };
    return store.products[index];
  }
  const product = {
    id: crypto.randomUUID(),
    active: true,
    available: true,
    stock: 0,
    rating: 5,
    ...data,
  };
  store.products.push(product);
  return product;
}
