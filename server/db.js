import postgres from "postgres";
import dotenv from "dotenv";

dotenv.config({ path: ".env.server" });
dotenv.config();

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "Missing DATABASE_URL. Set it in .env.server (or .env) using your Supabase Postgres connection string.",
  );
}

const sql = postgres(connectionString, {
  ssl: "require",
  max: 5,
});

export default sql;
