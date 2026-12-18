import "dotenv/config";

// Export validated application environment settings.
export const environment = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 3000),
  databaseUrl: process.env.DATABASE_URL || "",
  jwtSecret:
    process.env.JWT_SECRET || "development-only-secret-change-in-production",
  appUrl: process.env.APP_URL || "http://localhost:3000",
};
