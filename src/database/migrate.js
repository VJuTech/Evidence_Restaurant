import fs from "fs";
import path from "path";
import { pool } from "./connection.js";

// Apply the initial PostgreSQL schema migration before application traffic.
async function migrate() {
  if (!pool) throw new Error("DATABASE_URL is required to run migrations");
  const sql = fs.readFileSync(
    path.join(process.cwd(), "src", "database", "schema.sql"),
    "utf8",
  );
  await pool.query(sql);
  console.log("Database migration completed");
  await pool.end();
}

migrate().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
