import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { closeDb, getDb } from "@/shared/db";
import { AppError } from "@/shared/errors";

/**
 * Stops before touching a database that belongs to something else. Drizzle's
 * migration table shows that this app already set the database up.
 */
async function checkDatabaseIsOurs() {
  const { rows } = await getDb().execute<{ has_journal: boolean; other_objects: string | null }>(sql`
    SELECT
      to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS has_journal,
      (SELECT string_agg(name, ', ') FROM (
        SELECT c.relname AS name FROM pg_class c
          WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r', 'p', 'v', 'm', 'f', 'S')
        UNION ALL
        SELECT t.typname FROM pg_type t
          WHERE t.typnamespace = 'public'::regnamespace AND t.typtype = 'e'
      ) AS found) AS other_objects
  `);
  const state = rows[0];
  if (!state?.has_journal && state?.other_objects) {
    throw new AppError(
      `This database is not empty, so nothing was changed. It already has: ${state.other_objects}.\n` +
        "Create a new, empty Neon database, put its URL in .env, then run this again.",
    );
  }
}

function errorCode(error: unknown): string | undefined {
  let current: unknown = error;
  while (current instanceof Error) {
    if ("code" in current && typeof current.code === "string") return current.code;
    current = current.cause;
  }
  return undefined;
}

function explain(error: unknown): string | null {
  if (error instanceof AppError) return error.message;
  switch (errorCode(error)) {
    case "ENOTFOUND":
    case "EREFUSED":
    case "EAI_AGAIN":
      return "Could not find the database address. Check DATABASE_URL in .env. If it is right, try another network, such as a mobile hotspot.";
    case "ECONNREFUSED":
    case "ETIMEDOUT":
      return "Found the database address but could not connect. This network may block port 5432. Try another network.";
    case "28P01":
      return "The database password was refused. Copy a new connection URL from Neon into .env.";
    default:
      return null;
  }
}

async function main() {
  await checkDatabaseIsOurs();
  await migrate(getDb(), { migrationsFolder: "drizzle" });
  console.log("Connected. The database is set up and up to date.");
}

main()
  .catch((error: unknown) => {
    const message = explain(error);
    if (message) console.error(message);
    else console.error("Database setup failed:", error);
    process.exitCode = 1;
  })
  .finally(closeDb);
