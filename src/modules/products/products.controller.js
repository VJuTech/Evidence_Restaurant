import { findProduct, listProducts, saveProduct } from "./products.model.js";
import { store, audit } from "../store.js";

// Return searchable public product listings.
export function list(req, res) {
  res.json({
    success: true,
    message: "Products retrieved successfully",
    data: listProducts(req.query),
  });
}

// Return a single product or 404 if unavailable.
export function detail(req, res) {
  const product = findProduct(req.params.id);
  if (!product)
    return res.status(404).json({
      success: false,
      message: "Product not found",
      error: { code: "PRODUCT_NOT_FOUND" },
    });
  res.json({
    success: true,
    message: "Product retrieved successfully",
    data: product,
  });
}

// Return food-specific public products.
export function food(req, res) {
  res.json({
    success: true,
    message: "Food products retrieved successfully",
    data: listProducts({ ...req.query, type: "food" }),
  });
}

// Return clothing-specific public products.
export function clothing(req, res) {
  res.json({
    success: true,
    message: "Clothing products retrieved successfully",
    data: listProducts({ ...req.query, type: "clothing" }),
  });
}

// Create or update a product from the administrative interface.
export function adminSave(req, res) {
  const product = saveProduct(req.body, req.params.id);
  if (!product)
    return res.status(404).json({
      success: false,
      message: "Product not found",
      error: { code: "PRODUCT_NOT_FOUND" },
    });
  audit(
    req.user.id,
    req.params.id ? "UPDATE_PRODUCT" : "CREATE_PRODUCT",
    product.id,
    { name: product.name },
  );
  res.status(req.params.id ? 200 : 201).json({
    success: true,
    message: "Product saved successfully",
    data: product,
  });
}

// Soft archive a product while retaining order history.
export function archive(req, res) {
  const product = findProduct(req.params.id);
  if (!product)
    return res.status(404).json({
      success: false,
      message: "Product not found",
      error: { code: "PRODUCT_NOT_FOUND" },
    });
  product.active = false;
  audit(req.user.id, "ARCHIVE_PRODUCT", product.id, { name: product.name });
  res.json({
    success: true,
    message: "Product archived successfully",
    data: product,
  });
}

// Return public categories.
export function categories(req, res) {
  res.json({
    success: true,
    message: "Categories retrieved successfully",
    data: store.categories,
  });
}
