import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";

// Verify checkout redirects to a dedicated payment page and records confirmation.
test("checkout opens a dedicated payment page", async () => {
  const app = createApp();
  const login = await request(app).post("/api/v1/auth/login").send({
    email: "admin@evidence.com",
    password: "Admin123!",
  });
  const cookie = login.headers["set-cookie"][0].split(";")[0];

  const checkout = await request(app)
    .get("/checkout")
    .set("Cookie", cookie);
  assert.equal(checkout.status, 200);
  assert.doesNotMatch(checkout.text, /Blessed Evidence Collection\/Eatries/);
  assert.doesNotMatch(checkout.text, /5123986346/);

  await request(app)
    .post("/api/v1/cart/items")
    .set("Cookie", cookie)
    .send({ productId: "food-1", quantity: 1 });
  const order = await request(app)
    .post("/api/v1/orders")
    .set("Cookie", cookie)
    .send({
      deliveryMethod: "delivery",
      recipientName: "Test Customer",
      phone: "08000000001",
      address: "Test Address",
    });
  const payment = await request(app)
    .post("/api/v1/payments/initialize")
    .set("Cookie", cookie)
    .send({ orderId: order.body.data.id });

  assert.equal(payment.status, 201);
  assert.equal(payment.body.data.provider, "bank_transfer");
  assert.deepEqual(payment.body.data.accountDetails, {
    accountName: "Blessed Evidence Collection/Eatries",
    accountNumber: "5123986346",
    bankName: "Moni Point",
  });

  const paymentPage = await request(app)
    .get(`/payment/${payment.body.data.id}`)
    .set("Cookie", cookie);
  assert.equal(paymentPage.status, 200);
  assert.match(paymentPage.text, /Blessed Evidence Collection\/Eatries/);
  assert.match(paymentPage.text, /5123986346/);
  assert.match(paymentPage.text, /Moni Point/);
  assert.match(paymentPage.text, /I have made payment/);

  const confirmation = await request(app)
    .post(`/api/v1/payments/${payment.body.data.id}/customer-confirm`)
    .set("Cookie", cookie);
  assert.equal(confirmation.status, 200);
  assert.equal(confirmation.body.data.status, "awaiting_confirmation");
});
