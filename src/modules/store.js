import crypto from "crypto";
import bcrypt from "bcryptjs";

// In-memory development store; PostgreSQL migrations are used in production.
export const store = {
  users: [],
  addresses: [],
  categories: [
    { id: "cat-food", name: "Food", type: "food", active: true },
    { id: "cat-clothing", name: "Clothing", type: "clothing", active: true },
  ],
  products: [],
  cart: { items: [] },
  coupons: [
    {
      code: "WELCOME20",
      type: "percentage",
      value: 20,
      maxDiscount: 5000,
      minimum: 0,
      used: 0,
      limit: 1000,
      active: true,
    },
  ],
  orders: [],
  payments: [],
  deliveries: [],
  notifications: [],
  messages: [],
  auditLogs: [],
  inventoryMovements: [],
  deliveryZones: [
    { id: "lagos-central", name: "Lagos Central", fee: 1500, active: true },
  ],
};

// Seed the storefront with realistic Nigerian restaurant and clothing products.
export function seedStore() {
  if (store.products.length) return;
  store.products = [
    {
      id: "food-1",
      type: "food",
      categoryId: "cat-food",
      name: "Jollof Rice & Chicken",
      description: "Flame-grilled chicken with signature party jollof rice.",
      price: "5000",
      discountPrice: "4000",
      image:
        "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?auto=format&fit=crop&w=900&q=85",
      active: true,
      available: true,
      stock: 30,
      rating: 4.9,
    },
    {
      id: "food-2",
      type: "food",
      categoryId: "cat-food",
      name: "Smoked Jollof Special",
      description:
        "Premium smoky jollof served with plantain and spicy turkey.",
      price: "6500",
      discountPrice: "5200",
      image:
        "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85",
      active: true,
      available: true,
      stock: 18,
      rating: 4.8,
    },
    {
      id: "food-3",
      type: "food",
      categoryId: "cat-food",
      name: "Fried Rice Combo",
      description: "Fried rice, succulent chicken, salad and house sauce.",
      price: "4500",
      discountPrice: "3800",
      image:
        "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=900&q=85",
      active: true,
      available: true,
      stock: 25,
      rating: 4.7,
    },
    {
      id: "cloth-1",
      type: "clothing",
      categoryId: "cat-clothing",
      name: "Evidence Signature Tee",
      description: "Premium heavyweight cotton branded T-shirt.",
      price: "8000",
      discountPrice: "6500",
      image:
        "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85",
      active: true,
      available: true,
      stock: 40,
      sizes: ["S", "M", "L", "XL"],
      colours: ["Black", "White", "Gold"],
      rating: 4.9,
    },
    {
      id: "cloth-2",
      type: "clothing",
      categoryId: "cat-clothing",
      name: "Classic Black Polo",
      description: "Smart casual polo for every occasion.",
      price: "12000",
      discountPrice: null,
      image:
        "https://images.unsplash.com/photo-1625910513413-5fc45a09c0c5?auto=format&fit=crop&w=900&q=85",
      active: true,
      available: true,
      stock: 22,
      sizes: ["M", "L", "XL", "XXL"],
      colours: ["Black", "Navy"],
      rating: 4.6,
    },
    {
      id: "cloth-3",
      type: "clothing",
      categoryId: "cat-clothing",
      name: "Executive Wear Set",
      description: "Elegant modern outfit set with a tailored finish.",
      price: "25000",
      discountPrice: "20000",
      image:
        "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=85",
      active: true,
      available: true,
      stock: 12,
      sizes: ["S", "M", "L", "XL"],
      colours: ["Brown", "Cream", "Navy"],
      rating: 4.8,
    },
  ];
  const password = bcrypt.hashSync("Admin123!", 10);
  store.users.push({
    id: "admin-1",
    name: "Evidence Administrator",
    email: "admin@evidence.com",
    phone: "08000000000",
    password,
    role: "super_admin",
    status: "active",
  });
}

// Add an immutable audit record for important operations.
export function audit(userId, action, resource, details = {}) {
  store.auditLogs.unshift({
    id: crypto.randomUUID(),
    userId,
    action,
    resource,
    details,
    timestamp: new Date().toISOString(),
  });
}

// Create a short traceable order reference.
export function createReference(prefix = "EV") {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}
