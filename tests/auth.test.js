import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";

// Verify a remembered login creates a 30-day HTTP-only cookie.
test("remembered login creates a persistent authentication cookie", async () => {
  const response = await request(createApp()).post("/api/v1/auth/login").send({
    email: "admin@evidence.com",
    password: "Admin123!",
    rememberMe: true,
  });

  assert.equal(response.status, 200);
  const cookie = response.headers["set-cookie"].find((item) =>
    item.startsWith("token="),
  );
  assert.match(cookie, /Max-Age=2592000/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
});

// Verify an unchecked remember option creates a browser-session cookie.
test("login without remember creates a session authentication cookie", async () => {
  const response = await request(createApp()).post("/api/v1/auth/login").send({
    email: "admin@evidence.com",
    password: "Admin123!",
    rememberMe: false,
  });

  assert.equal(response.status, 200);
  const cookie = response.headers["set-cookie"].find((item) =>
    item.startsWith("token="),
  );
  assert.doesNotMatch(cookie, /Max-Age=/);
  assert.doesNotMatch(cookie, /Expires=/);
});
