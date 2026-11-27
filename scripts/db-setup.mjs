// Creates the tables in db/schema.sql. Safe to run again (CREATE TABLE IF NOT EXISTS).
import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Add it to .env.local.");
  process.exit(1);
}
const sql = neon(process.env.DATABASE_URL);
const schema = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
await sql.query(schema);
const [{ count }] = await sql`SELECT count(*)::int AS count FROM applications`;
console.log(`Database ready. applications table has ${count} rows.`);
