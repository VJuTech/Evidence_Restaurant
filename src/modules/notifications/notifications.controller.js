import crypto from "crypto";
import { store } from "../store.js";

// Create an in-app notification and optional email-provider hook.
export function notify(userId, title, message, type = "info") {
  const notification = {
    id: crypto.randomUUID(),
    userId,
    title,
    message,
    type,
    read: false,
    createdAt: new Date().toISOString(),
  };
  store.notifications.unshift(notification);
  return notification;
}

// Return notifications belonging to the authenticated customer.
export function listNotifications(req, res) {
  res.json({
    success: true,
    message: "Notifications retrieved",
    data: store.notifications.filter((item) => item.userId === req.user.id),
  });
}
