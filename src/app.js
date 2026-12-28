import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import compression from "compression";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";
import { seedStore, store } from "./modules/store.js";
import { verifyDatabase } from "./database/connection.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { authenticate } from "./middleware/authenticate.js";
import {
  authRoutes,
  productRoutes,
  cartRoutes,
  checkoutRoutes,
  orderRoutes,
  paymentRoutes,
  deliveryRoutes,
  adminRoutes,
  notificationRoutes,
} from "./Routes/index.js";
import { renderPaymentPage } from "./Controllers/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Configure the complete Express application and view engine.
export function createApp() {
  seedStore();
  const app = express();
  app.locals.appUrl = (process.env.APP_URL || "http://localhost:3000").replace(
    /\/+$/,
    "",
  );

  app.set("view engine", "ejs");
  app.set("views", path.join(__dirname, "views"));
  app.set("trust proxy", 1);
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(compression());
  app.use(pinoHttp());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use((req, res, next) => {
    const host = req.get("host");
    res.locals.currentPath = req.path;
    res.locals.currentOrigin = host
      ? `${req.protocol}://${host}`
      : (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
    next();
  });
  app.use("/public", express.static(path.join(__dirname, "public")));
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: "draft-7",
      legacyHeaders: false,
    }),
  );

  app.get("/", (req, res) =>
    res.render("pages/home", {
      title: "Evidence Restaurant",
      page: "home",
      user: req.user,
    }),
  );
  app.get("/health", async (req, res) => {
    let dbReady = false;
    try {
      dbReady = await verifyDatabase();
    } catch {}
    res.status(200).json({
      success: true,
      message: "Evidence Restaurant is healthy",
      data: {
        status: "ok",
        database: dbReady ? "connected" : "development-memory",
      },
    });
  });

  app.use("/api/v1/auth", authRoutes);
  app.get("/api/v1/categories", (req, res) => {
    res.json({
      success: true,
      message: "Categories retrieved successfully",
      data: store.categories,
    });
  });
  app.use("/api/v1/products", productRoutes);
  app.use("/api/v1/cart", authenticate, cartRoutes);
  app.use("/api/v1", checkoutRoutes);
  app.use("/api/v1/orders", authenticate, orderRoutes);
  app.use("/api/v1/payments", paymentRoutes);
  app.use("/api/v1", deliveryRoutes);
  app.use("/api/v1/admin", authenticate, adminRoutes);
  app.use("/api/v1", notificationRoutes);

  app.get("/menu", (req, res) =>
    res.render("pages/menu", { title: "Menu", page: "menu", user: req.user }),
  );
  app.get("/clothing", (req, res) =>
    res.render("pages/clothing", {
      title: "Clothing",
      page: "clothing",
      user: req.user,
    }),
  );
  app.get("/cart", authenticate, (req, res) =>
    res.render("pages/cart", {
      title: "Shopping Cart",
      page: "cart",
      user: req.user,
    }),
  );
  app.get("/checkout", authenticate, (req, res) =>
    res.render("pages/checkout", {
      title: "Checkout",
      page: "checkout",
      user: req.user,
    }),
  );
  app.get("/payment/:id", authenticate, renderPaymentPage);
  app.get("/products/:id", (req, res) => {
    const product = store.products.find((item) => item.id === req.params.id);
    res.render("pages/product-detail", {
      title: "Product Details",
      page: "product-detail",
      productId: req.params.id,
      activeNav: product?.type === "clothing" ? "clothing" : "menu",
      user: req.user,
    });
  });
  app.get("/dashboard", authenticate, (req, res) => {
    res.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, proxy-revalidate",
    );
    res.render("pages/dashboard", {
      title: "Dashboard",
      page: "dashboard",
      user: req.user,
    });
  });
  app.get("/login", (req, res) =>
    res.render("pages/login", {
      title: "Login",
      page: "login",
      user: req.user,
    }),
  );
  app.get("/register", (req, res) =>
    res.render("pages/register", {
      title: "Register",
      page: "register",
      user: req.user,
    }),
  );
  app.get("/about", (req, res) =>
    res.render("pages/about", {
      title: "About Evidence",
      page: "about",
      user: req.user,
    }),
  );
  app.get("/contact", (req, res) =>
    res.render("pages/contact", {
      title: "Contact Evidence",
      page: "contact",
      user: req.user,
    }),
  );
  app.get("/admin-login", (req, res) =>
    res.render("pages/admin-login", {
      title: "Administrator Login",
      page: "admin-login",
      user: req.user,
    }),
  );

  app.use(errorHandler);
  return app;
}
