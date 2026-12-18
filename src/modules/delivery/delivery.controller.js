import { assignDelivery, updateDeliveryStatus } from "./delivery.model.js";
import { store } from "../store.js";

// List delivery zones and fees.
export function zones(req, res) {
  res.json({
    success: true,
    message: "Delivery zones retrieved",
    data: [
      { id: "lagos-central", name: "Lagos Central", fee: 1500, active: true },
    ],
  });
}

// Create a delivery zone.
export function createZone(req, res) {
  res.status(201).json({
    success: true,
    message: "Delivery zone created",
    data: { id: cryptoRandom(), ...req.body },
  });
}

// Assign a delivery to personnel.
export function assign(req, res) {
  res.status(201).json({
    success: true,
    message: "Delivery assigned",
    data: assignDelivery(req.body.orderId, req.body.riderId, req.user.id),
  });
}

// View deliveries for the authenticated rider or staff.
export function assignments(req, res) {
  res.json({
    success: true,
    message: "Assigned deliveries retrieved",
    data: store.deliveries,
  });
}

// Update a delivery status by the assigned rider.
export function update(req, res) {
  res.json({
    success: true,
    message: "Delivery status updated",
    data: updateDeliveryStatus(
      req.params.id,
      req.body.status,
      req.user.id,
      req.body.reason,
    ),
  });
}

// Small local identifier helper for zone records.
function cryptoRandom() {
  return `zone-${Date.now().toString(36)}`;
}
