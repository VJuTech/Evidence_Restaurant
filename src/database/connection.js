import pg from "pg";
import { environment } from "../config/environment.js";

// Create a PostgreSQL pool only when a database URL is configured.
export const pool = environment.databaseUrl
  ? new pg.Pool({
      connectionString: environment.databaseUrl,
      ssl:
        environment.nodeEnv === "production"
          ? { rejectUnauthorized: false }
          : false,
    })
  : null;

// Verify PostgreSQL connectivity for readiness checks.
export async function verifyDatabase() {
  if (!pool) return false;
  await pool.query("SELECT 1");
  return true;
}
