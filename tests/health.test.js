import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";

// Verify the public health endpoint responds successfully.
test("health endpoint is available", async () => {
  const response = await request(createApp()).get("/health");
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
});

// Verify public product filtering and storefront data.
test("public products endpoint returns seeded products", async () => {
  const response = await request(createApp()).get("/api/v1/products");
  assert.equal(response.status, 200);
  assert.ok(response.body.data.length >= 1);
});

// Verify dedicated About, Contact and Administrator login pages render.
for (const route of ["/about", "/contact", "/admin-login"]) {
  test(`${route} page is available`, async () => {
    const response = await request(createApp()).get(route);
    assert.equal(response.status, 200);
  });
}

// Verify the professional footer is present on the storefront.
test("homepage contains the reusable footer", async () => {
  const response = await request(createApp()).get("/");
  assert.equal(response.status, 200);
  assert.match(response.text, /All Rights Reserved/);
  assert.match(response.text, /Privacy Policy/);
});
