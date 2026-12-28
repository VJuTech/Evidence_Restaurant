import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";

// Verify a customer can remove an item and receive the updated cart.
test("customer can remove a cart item", async () => {
  const app = createApp();
  const login = await request(app).post("/api/v1/auth/login").send({
    email: "admin@evidence.com",
    password: "Admin123!",
  });
  const cookie = login.headers["set-cookie"][0].split(";")[0];

  const added = await request(app)
    .post("/api/v1/cart/items")
    .set("Cookie", cookie)
    .send({ productId: "food-1", quantity: 1 });
  const itemId = added.body.data.items[0].id;

  const removed = await request(app)
    .delete(`/api/v1/cart/items/${itemId}`)
    .set("Cookie", cookie);

  assert.equal(removed.status, 200);
  assert.equal(removed.body.data.items.length, 0);
  assert.equal(removed.body.data.payable, 0);

  const missing = await request(app)
    .delete(`/api/v1/cart/items/${itemId}`)
    .set("Cookie", cookie);
  assert.equal(missing.status, 404);
});
