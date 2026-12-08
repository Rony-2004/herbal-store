import { spawn } from "node:child_process";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import sharp from "sharp";
import { createAdmin } from "@/modules/auth/service";
import { createProduct } from "@/modules/catalog";
import { updateSettings } from "@/modules/settings";
import { closeDb, getDb } from "@/shared/db";

/**
 * Runs the app on a temporary in-memory database with sample data. It never
 * uses DATABASE_URL from .env, and everything is lost when it stops.
 *
 * Admin: log in at /admin/login with the email and password below. They exist
 * only in this temporary database, which only this computer can reach.
 * Customers log in with Clerk (Google or an email code), so the Clerk keys in
 * .env are needed for customer login. Clerk accounts are not stored here.
 */
const TEST_ADMIN = { name: "Test Admin", email: "admin@local.test", password: "local-test-only-1" };
const DB_PORT = 54329;

process.env.DATABASE_URL = `postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/postgres?sslmode=disable`;
process.env.DATABASE_POOL_MAX = "1";

const escapeXml = (text: string) => text.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** A simple drawn bottle or jar, so the sample shop looks like a shop. */
async function sampleImage(label: string, background: string, bottle: string, jar: boolean): Promise<File> {
  const body = jar
    ? `<rect x="170" y="230" width="260" height="250" rx="40" fill="${bottle}"/><rect x="190" y="180" width="220" height="70" rx="18" fill="#1f2a24"/>`
    : `<rect x="210" y="190" width="180" height="300" rx="46" fill="${bottle}"/><rect x="255" y="120" width="90" height="90" rx="18" fill="#1f2a24"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600">
    <rect width="600" height="600" fill="${background}"/>
    <circle cx="300" cy="330" r="220" fill="#fff" opacity="0.45"/>
    ${body}
    <rect x="${jar ? 200 : 225}" y="300" width="${jar ? 200 : 150}" height="110" rx="14" fill="#fff"/>
    <path d="M280 370c-4-26 12-44 40-48 0 28-14 44-40 48Z" fill="#0c7f3a"/>
    <text x="300" y="560" font-size="34" font-weight="700" font-family="sans-serif" fill="#1f2a24" text-anchor="middle">${escapeXml(label)}</text>
  </svg>`;
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new File([new Uint8Array(png)], "sample.png", { type: "image/png" });
}

const SAMPLES = [
  { name: "Sample Ashwagandha Powder 100 g", category: "Powders", mrp: "349", price: "279", stock: "25", colours: ["#e8f6ed", "#c9a46a"], jar: true },
  { name: "Sample Tulsi Drops 30 ml", category: "Drops", mrp: "199", price: "169", stock: "4", colours: ["#fff1e7", "#2f7d4f"], jar: false },
  { name: "Sample Triphala Tablets 60", category: "Tablets", mrp: "250", price: "250", stock: "40", colours: ["#eef3ff", "#7b5a3a"], jar: true },
  { name: "Sample Neem Face Wash 100 ml", category: "Skin care", mrp: "180", price: "149", stock: "18", colours: ["#f3f0ff", "#3d8f5a"], jar: false },
  { name: "Sample Giloy Juice 500 ml", category: "Juices", mrp: "299", price: "239", stock: "0", colours: ["#fff8e1", "#58913c"], jar: false },
  { name: "Sample Herbal Green Tea 25 bags", category: "Teas", mrp: "220", price: "189", stock: "30", colours: ["#e9f7f2", "#0c7f3a"], jar: true },
] as const;

async function seed() {
  await migrate(getDb(), { migrationsFolder: "drizzle" });
  const adminId = await createAdmin(TEST_ADMIN);
  await updateSettings(
    { shopName: "Herbal Store (test)", payeeName: "TEST ONLY", whatsappNumber: "" },
    await sampleImage("TEST, NOT A REAL QR", "#eeeeee", "#777777", true),
    adminId,
  );
  for (const sample of SAMPLES) {
    await createProduct(
      {
        name: sample.name,
        category: sample.category,
        description: "Sample product for local testing only.",
        ingredients: "Sample ingredients",
        howToUse: "Sample directions",
        warnings: "Sample warning. Not a real product.",
        batchNo: "TEST-1",
        expiryDate: "2099-12-31",
        manufacturer: "Sample manufacturer",
        mrpPaise: sample.mrp,
        pricePaise: sample.price,
        stock: sample.stock,
        isVisible: "on",
      },
      [await sampleImage(sample.category, sample.colours[0], sample.colours[1], sample.jar)],
      adminId,
    );
  }
}

async function main() {
  const database = await PGlite.create();
  const server = new PGLiteSocketServer({ db: database, host: "127.0.0.1", port: DB_PORT });
  await server.start();
  await seed();
  // Frees the only connection, so the app can use it.
  await closeDb();
  console.log(
    "\nTemporary test database ready.\n" +
      `Admin: http://localhost:3001/admin/login  ${TEST_ADMIN.email} (password in scripts/dev-local.ts)\n` +
      "Shop: http://localhost:3001 (customers log in with Clerk)\n",
  );

  const next = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", "3001"],
    { stdio: "inherit" },
  );
  const stop = () => next.kill();
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  next.on("exit", (code) => process.exit(code ?? 0));
}

main().catch((error: unknown) => {
  console.error("Could not start local test mode:", error);
  process.exit(1);
});
