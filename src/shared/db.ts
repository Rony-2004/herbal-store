import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import { lookUpHostThrough } from "./database-dns";

/** A database or an open transaction. Services accept either. */
export type Executor = PgDatabase<PgQueryResultHKT, Record<string, never>>;

const store = globalThis as unknown as { herbalPool?: Pool };
let instance: ReturnType<typeof connect> | undefined;

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is missing. Copy .env.example to .env and set it.");
  }
  // Optional: look up the database address through other DNS servers, for
  // networks whose router refuses to look it up. See README.
  const dnsServers = (process.env.DATABASE_DNS_SERVERS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (dnsServers.length > 0) lookUpHostThrough(new URL(connectionString).hostname, dnsServers);

  const pool = new Pool({
    connectionString,
    max: Number(process.env.DATABASE_POOL_MAX ?? 5),
    connectionTimeoutMillis: 15_000,
    idleTimeoutMillis: 10_000,
  });
  // Neon closes idle connections. Without a listener, that would crash Node.
  pool.on("error", (error) => console.error("Idle database connection closed:", error.message));
  return pool;
}

function connect() {
  // The pool is kept on globalThis so dev reloads do not leak connections.
  store.herbalPool ??= createPool();
  return drizzle(store.herbalPool);
}

/** Connects on first use, so `next build` works without a database. */
export function getDb() {
  instance ??= connect();
  return instance;
}

export async function closeDb(): Promise<void> {
  await store.herbalPool?.end();
  store.herbalPool = undefined;
  instance = undefined;
}
