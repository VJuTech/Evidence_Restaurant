import bcrypt from "bcryptjs";
import crypto from "crypto";
import { store } from "../store.js";

// Find a user by email address.
export function findUserByEmail(email) {
  return store.users.find(
    (user) => user.email.toLowerCase() === email.toLowerCase(),
  );
}

// Create a customer account with a securely hashed password.
export function createCustomer({ name, email, phone, password }) {
  if (findUserByEmail(email)) {
    const error = new Error("An account with this email already exists");
    error.status = 409;
    error.code = "EMAIL_EXISTS";
    throw error;
  }
  const user = {
    id: crypto.randomUUID(),
    name,
    email: email.toLowerCase(),
    phone,
    password: bcrypt.hashSync(password, 12),
    role: "customer",
    status: "active",
  };
  store.users.push(user);
  return user;
}

// Verify a supplied password against its hash.
export function verifyPassword(user, password) {
  return Boolean(user && bcrypt.compareSync(password, user.password));
}
