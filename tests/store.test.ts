import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import sharp from "sharp";
import { beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

// A real Postgres running in memory. Tests never touch the Neon database.
const client = new PGlite();
const db = drizzle(client);
vi.mock("@/shared/db", () => ({ getDb: () => db }));


const auth = await import("@/modules/auth/service");
const cart = await import("@/modules/cart");
const catalog = await import("@/modules/catalog");
const media = await import("@/modules/media");
const orders = await import("@/modules/orders");
const payments = await import("@/modules/payments");
const settings = await import("@/modules/settings");

const ADMIN_PASSWORD = "admin-test-password-1";
let adminId: string;
let customerId: string;
let otherId: string;
let png: File;

const product = (overrides: Record<string, string> = {}) => ({
  name: "Ashwagandha",
  category: "Wellness",
  description: "Root powder",
  ingredients: "Withania somnifera",
  howToUse: "Once a day",
  warnings: "Ask a doctor if pregnant",
  batchNo: "B1",
  expiryDate: "2099-12-31",
  manufacturer: "Test Herbals",
  licenceNo: "",
  mrpPaise: "250",
  pricePaise: "199.50",
  stock: "5",
  isVisible: "on",
  ...overrides,
});

const checkout = (paymentMethod: "cod" | "upi", expectedTotalPaise: number) => ({
  shipName: "Test Customer",
  shipPhone: "+91 98765 43210",
  shipAddress: "12 Test Street",
  shipCity: "Kolkata",
  shipState: "West Bengal",
  shipPincode: "700001",
  paymentMethod,
  expectedTotalPaise: String(expectedTotalPaise),
});

const addProduct = (overrides?: Record<string, string>) =>
  catalog.createProduct(product(overrides), [png], adminId);
const stockOf = async (id: string) => (await catalog.getProductForAdmin(id))?.stock;

async function order(method: "cod" | "upi", productId: string, quantity = 2) {
  await cart.addToCart(customerId, { productId, quantity });
  return orders.placeOrder(customerId, checkout(method, 19950 * quantity));
}

let nextUtr = 100000000000;
const pay = (orderId: string, utr = String(nextUtr++)) =>
  orders.submitUpiPayment(customerId, orderId, { utr, screenshot: png });
const stateOf = async (id: string) => {
  const found = await orders.getOrderForAdmin(id);
  return [found?.order.status, found?.payment.status];
};

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "drizzle" });
  const pixels = await sharp({ create: { width: 40, height: 40, channels: 3, background: "green" } }).png().toBuffer();
  png = new File([new Uint8Array(pixels)], "photo.png", { type: "image/png" });
});

beforeEach(async () => {
  await client.exec("TRUNCATE users, sessions, admin_setup_tokens, rate_limits, images, products, orders, settings CASCADE");
  adminId = await auth.createAdmin({ name: "Admin", email: "admin@example.test", password: ADMIN_PASSWORD });
  customerId = (await auth.findOrCreateClerkCustomer("user_customer", async () => "Customer")).id;
  otherId = (await auth.findOrCreateClerkCustomer("user_other", async () => "Other")).id;
  await settings.updateSettings(
    { shopName: "Test Shop", payeeName: "Test", whatsappNumber: "98765 43210" },
    png,
    adminId,
  );
});

describe("Clerk customers", () => {
  test("a Clerk user gets one shop record, created on their first visit", async () => {
    let profileFetches = 0;
    const getName = async () => {
      profileFetches++;
      return "Asha Rao";
    };
    const [first, second] = await Promise.all([
      auth.findOrCreateClerkCustomer("user_new", getName),
      auth.findOrCreateClerkCustomer("user_new", getName),
    ]);
    expect(first).toEqual(second);
    expect(first).toMatchObject({ role: "customer", name: "Asha Rao", email: null });
    const again = await auth.findOrCreateClerkCustomer("user_new", getName);
    expect(again.id).toBe(first.id);
    expect(profileFetches).toBeLessThanOrEqual(2);
  });

  test("a name changed in the shop is kept, not overwritten by Clerk", async () => {
    await auth.updateName(customerId, "New Name");
    const user = await auth.findOrCreateClerkCustomer("user_customer", async () => "Clerk Name");
    expect(user).toMatchObject({ id: customerId, name: "New Name" });
  });

  test("updating a name never touches the admin", async () => {
    await auth.updateName(adminId, "Hacked");
    const { token } = await auth.createSession(adminId);
    expect((await auth.findSessionUser(token))?.name).toBe("Admin");
  });
});


describe("admin email login", () => {
  test("the admin logs in with email and password, and email case does not matter", async () => {
    expect(await auth.verifyAdminLogin({ email: "ADMIN@example.test", password: ADMIN_PASSWORD })).toBe(adminId);
    await expect(auth.verifyAdminLogin({ email: "admin@example.test", password: "wrong-password" })).rejects.toThrow("Wrong email or password");
    await expect(auth.verifyAdminLogin({ email: "nobody@example.test", password: ADMIN_PASSWORD })).rejects.toThrow("Wrong email or password");
  });

  test("repeated wrong passwords are blocked, even if the right one comes next", async () => {
    for (let i = 0; i < 10; i++) {
      await expect(auth.verifyAdminLogin({ email: "admin@example.test", password: "wrong" })).rejects.toThrow("Wrong");
    }
    await expect(auth.verifyAdminLogin({ email: "admin@example.test", password: ADMIN_PASSWORD })).rejects.toThrow("Too many");
  });

  test("only one admin can exist", async () => {
    await expect(auth.createAdmin({ name: "Second", email: "second@example.test", password: ADMIN_PASSWORD })).rejects.toThrow("admin already exists");
  });

  test("customers and the admin can never use each other's login", async () => {
    await expect(client.exec("UPDATE users SET email = 'x@example.test', password_hash = 'x' WHERE role = 'customer'")).rejects.toThrow();
    await expect(client.exec("UPDATE users SET clerk_id = 'user_admin' WHERE role = 'admin'")).rejects.toThrow();
    await expect(client.exec("INSERT INTO users (role, name) VALUES ('customer', 'No login')")).rejects.toThrow();
  });

  test("resetting the password signs the admin out and clears the lock", async () => {
    const { token } = await auth.createSession(adminId);
    await auth.resetAdminPassword("a-new-password-456");
    expect(await auth.findSessionUser(token)).toBeNull();
    expect(await auth.verifyAdminLogin({ email: "admin@example.test", password: "a-new-password-456" })).toBe(adminId);
  });
});

describe("my orders", () => {
  test("active and past orders are listed separately, with pictures", async () => {
    const productId = await addProduct();
    const active = await order("cod", productId, 1);
    const done = await order("cod", productId, 1);
    await orders.rejectOrder(done, { reason: "Test" });
    const activeList = await orders.listCustomerOrders(customerId, "active");
    const pastList = await orders.listCustomerOrders(customerId, "past");
    expect(activeList.map((o) => o.id)).toEqual([active]);
    expect(pastList.map((o) => o.id)).toEqual([done]);
    expect(activeList[0]).toMatchObject({ itemCount: 1, names: ["Ashwagandha"] });
    expect(activeList[0]?.imageIds[0]).toBeTruthy();
    expect(await orders.listCustomerOrders(otherId, "active")).toEqual([]);
    expect(await orders.countActiveOrders(customerId)).toBe(1);
  });

  test("buy again only reads the customer's own orders", async () => {
    const orderId = await order("cod", await addProduct(), 3);
    expect(await orders.getOrderLinesForReorder(customerId, orderId)).toEqual([{ productId: expect.any(String), quantity: 3 }]);
    expect(await orders.getOrderLinesForReorder(otherId, orderId)).toEqual([]);
  });
});

describe("catalog", () => {
  test("hidden, expired and deleted products are not sold", async () => {
    const visible = await addProduct();
    const { isVisible: _, ...hidden } = product({ name: "Hidden" });
    await catalog.createProduct(hidden, [png], adminId);
    await addProduct({ name: "Expired", expiryDate: "2020-01-01" });
    await catalog.deleteProduct(await addProduct({ name: "Deleted" }));
    expect((await catalog.listProducts({})).items.map((p) => p.id)).toEqual([visible]);
  });

  test("each product shows its own cover picture", async () => {
    const a = await addProduct({ name: "A" });
    const b = await addProduct({ name: "B" });
    const { items } = await catalog.listProducts({});
    for (const id of [a, b]) {
      const full = await catalog.getProduct(id);
      expect(items.find((p) => p.id === id)?.imageId).toBe(full?.imageIds[0]);
    }
  });

  test("search treats wildcards as normal characters", async () => {
    await addProduct();
    expect((await catalog.listProducts({ search: "%" })).items).toHaveLength(0);
    expect((await catalog.listProducts({ search: "withania" })).items).toHaveLength(1);
  });

  test("rejects a price above the MRP", async () => {
    await expect(addProduct({ pricePaise: "300" })).rejects.toThrow("more than the MRP");
  });

  test("editing a product keeps stock reserved while the form was open", async () => {
    const id = await addProduct();
    await order("cod", id, 2);
    await catalog.updateProduct(
      id, product({ stock: "10" }), { newFiles: [], removeImageIds: [], originalStock: "5" }, adminId,
    );
    expect(await stockOf(id)).toBe(8);
  });

  test("a failed edit changes nothing, and the last picture cannot be removed", async () => {
    const id = await addProduct();
    const before = await catalog.getProductForAdmin(id);
    await expect(
      catalog.updateProduct(
        id, product({ name: "Changed" }),
        { newFiles: [], removeImageIds: before!.imageIds, originalStock: "5" }, adminId,
      ),
    ).rejects.toThrow("at least one picture");
    expect(await catalog.getProductForAdmin(id)).toEqual(before);
  });
});

describe("placing orders", () => {
  test("uses saved prices, reserves stock and empties the cart", async () => {
    const id = await addProduct();
    const found = await orders.getCustomerOrder(customerId, await order("cod", id));
    expect(found?.order).toMatchObject({ totalPaise: 39900, shipPhone: "+919876543210", status: "placed" });
    expect(await stockOf(id)).toBe(3);
    expect(await cart.countCartItems(customerId)).toBe(0);
  });

  test("submitting checkout twice makes one order", async () => {
    const id = await addProduct();
    await cart.addToCart(customerId, { productId: id, quantity: 1 });
    const results = await Promise.allSettled([
      orders.placeOrder(customerId, checkout("cod", 19950)),
      orders.placeOrder(customerId, checkout("cod", 19950)),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await stockOf(id)).toBe(4);
  });

  test("overselling fails and puts the cart and other stock back", async () => {
    const plenty = await addProduct({ name: "Plenty" });
    const scarce = await addProduct({ name: "Scarce", stock: "1" });
    await cart.addToCart(customerId, { productId: plenty, quantity: 1 });
    await cart.addToCart(customerId, { productId: scarce, quantity: 1 });
    await cart.addToCart(otherId, { productId: scarce, quantity: 1 });
    await orders.placeOrder(otherId, checkout("cod", 19950));
    await expect(orders.placeOrder(customerId, checkout("cod", 39900))).rejects.toThrow("Scarce is not available");
    expect(await stockOf(plenty)).toBe(5);
    expect(await cart.countCartItems(customerId)).toBe(2);
  });

  test("a changed price stops checkout instead of charging a new total", async () => {
    const id = await addProduct();
    await cart.addToCart(customerId, { productId: id, quantity: 1 });
    await expect(orders.placeOrder(customerId, checkout("cod", 100))).rejects.toThrow("has changed");
    expect(await stockOf(id)).toBe(5);
  });

  test("UPI needs a QR code", async () => {
    await client.exec("UPDATE settings SET qr_image_id = NULL");
    const id = await addProduct();
    await expect(order("upi", id)).rejects.toThrow("UPI payment is not available");
  });

  test("old orders keep the original name and price", async () => {
    const id = await addProduct();
    const orderId = await order("cod", id);
    await catalog.updateProduct(
      id, product({ name: "Renamed", pricePaise: "10", stock: "3" }),
      { newFiles: [], removeImageIds: [], originalStock: "3" }, adminId,
    );
    expect((await orders.getOrderForAdmin(orderId))?.items[0]).toMatchObject({ name: "Ashwagandha", unitPaise: 19950 });
  });
});

describe("payments and order steps", () => {
  test("cash on delivery is paid when delivered", async () => {
    const id = await order("cod", await addProduct());
    await orders.acceptOrder(id);
    expect(await stateOf(id)).toEqual(["accepted", "pending"]);
    await orders.shipOrder(id);
    await orders.deliverOrder(id);
    expect(await stateOf(id)).toEqual(["delivered", "paid"]);
  });

  test("UPI cannot be accepted before the customer submits proof", async () => {
    const id = await order("upi", await addProduct());
    await expect(orders.acceptOrder(id)).rejects.toThrow("has changed");
    await pay(id);
    expect(await stateOf(id)).toEqual(["payment_submitted", "submitted"]);
    await orders.acceptOrder(id);
    expect(await stateOf(id)).toEqual(["accepted", "paid"]);
  });

  test("a UTR cannot be used twice, and the failed try changes nothing", async () => {
    const productId = await addProduct();
    await pay(await order("upi", productId, 1), "123456789012");
    const second = await order("upi", productId, 1);
    await expect(pay(second, "123456789012")).rejects.toThrow("already used");
    expect(await stateOf(second)).toEqual(["placed", "pending"]);
  });

  test("bad UTRs, missing screenshots and other people's orders are refused", async () => {
    const id = await order("upi", await addProduct());
    await expect(pay(id, "12345")).rejects.toThrow("12-digit UTR");
    await expect(
      orders.submitUpiPayment(customerId, id, { utr: "123456789012", screenshot: undefined }),
    ).rejects.toThrow("Attach");
    await expect(
      orders.submitUpiPayment(otherId, id, { utr: "123456789012", screenshot: png }),
    ).rejects.toThrow("not waiting for payment");
    expect(await orders.getCustomerOrder(otherId, id)).toBeNull();
  });

  test("rejecting restores stock once and tracks the refund", async () => {
    const productId = await addProduct();
    const id = await order("upi", productId);
    await pay(id);
    await orders.acceptOrder(id);
    await orders.rejectOrder(id, { reason: "Damaged stock" });
    await expect(orders.rejectOrder(id, { reason: "Again" })).rejects.toThrow("has changed");
    expect(await stockOf(productId)).toBe(5);
    expect(await stateOf(id)).toEqual(["rejected", "refund_due"]);
    await orders.markRefunded(id);
    expect(await stateOf(id)).toEqual(["rejected", "refunded"]);
    await expect(orders.markRefunded(id)).rejects.toThrow("no refund due");
  });

  test.each([
    [undefined, "not_received"],
    ["on", "refund_due"],
  ])("rejecting submitted proof with moneyReceived=%s gives %s", async (moneyReceived, expected) => {
    const id = await order("upi", await addProduct());
    await pay(id);
    await orders.rejectOrder(id, { reason: "Could not confirm", moneyReceived });
    expect(await stateOf(id)).toEqual(["rejected", expected]);
  });

  test("the WhatsApp link has the number and order details", () => {
    const link = new URL(payments.whatsappLink("919876543210", { orderNo: 1001, totalPaise: 19950, utr: "123456789012" })!);
    expect(link.origin + link.pathname).toBe("https://wa.me/919876543210");
    expect(link.searchParams.get("text")).toContain("#1001");
    expect(link.searchParams.get("text")).toContain("₹199.50");
    expect(payments.whatsappLink("", { orderNo: 1, totalPaise: 1, utr: "" })).toBeNull();
  });
});

describe("images", () => {
  test("are stored as base64 WebP, and fake images are refused", async () => {
    const prepared = await media.prepareImage(png, "product");
    expect((await sharp(Buffer.from(prepared.base64, "base64")).metadata()).format).toBe("webp");
    const fake = new File(["<script>alert(1)</script>"], "photo.png", { type: "image/png" });
    await expect(media.prepareImage(fake, "product")).rejects.toThrow("could not be read");
    const svg = new File(['<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'], "a.png");
    await expect(media.prepareImage(svg, "product")).rejects.toThrow("could not be read");
  });

  test("a payment screenshot is only visible to its owner and the admin", async () => {
    const id = await order("upi", await addProduct());
    await pay(id);
    const screenshotId = (await orders.getOrderForAdmin(id))!.payment.screenshotId!;
    const view = (viewer: { id: string; role: "customer" | "admin" } | null) =>
      media.readImage(screenshotId, async () => viewer);
    expect(await view(null)).toBeNull();
    expect(await view({ id: otherId, role: "customer" })).toBeNull();
    expect(await view({ id: customerId, role: "customer" })).toMatchObject({ isPublic: false });
    expect(await view({ id: adminId, role: "admin" })).toMatchObject({ isPublic: false });
  });
});

test("WhatsApp numbers are normalised and bad ones refused", async () => {
  const save = (whatsappNumber: string) =>
    settings.updateSettings({ shopName: "Shop", payeeName: "", whatsappNumber }, undefined, adminId);
  for (const number of ["9876543210", "+91 98765-43210", "09876543210"]) {
    await save(number);
    expect(await settings.getSettings()).toMatchObject({ whatsappNumber: "919876543210" });
  }
  // Saving without a new file keeps the existing QR code.
  expect((await settings.getSettings()).qrImageId).not.toBeNull();
  await expect(save("12345")).rejects.toThrow("valid 10-digit");
});

describe("admin setup link", () => {
  const ADMIN_EMAIL = "admin@example.test";
  const setUp = (token: string, password = "chosen-password-1", repeated = password) =>
    auth.completeAdminSetup({ token, password, repeated });

  test("a new admin chooses their password from the link, and the link then stops working", async () => {
    await client.exec("DELETE FROM settings; DELETE FROM images; DELETE FROM users WHERE role = 'admin'");
    const token = await auth.createAdminWithSetupLink({ name: "Owner", email: "Owner@Example.test" });
    await expect(auth.verifyAdminLogin({ email: "owner@example.test", password: "chosen-password-1" })).rejects.toThrow("Wrong");
    expect(await auth.isSetupTokenValid(token)).toBe(true);
    const id = await setUp(token);
    expect(await auth.verifyAdminLogin({ email: "owner@example.test", password: "chosen-password-1" })).toBe(id);
    expect(await auth.isSetupTokenValid(token)).toBe(false);
    await expect(setUp(token, "another-password-2")).rejects.toThrow("expired or was already used");
  });

  test("a reset link keeps the old password until used, and only the newest link works", async () => {
    const first = (await auth.issueAdminSetupLink()).token;
    const { email, token } = await auth.issueAdminSetupLink();
    expect(email).toBe(ADMIN_EMAIL);
    expect(await auth.verifyAdminLogin({ email, password: ADMIN_PASSWORD })).toBe(adminId);
    await expect(setUp(first)).rejects.toThrow("expired");
    const { token: session } = await auth.createSession(adminId);
    await setUp(token, "brand-new-password-3");
    expect(await auth.findSessionUser(session)).toBeNull();
    await expect(auth.verifyAdminLogin({ email, password: ADMIN_PASSWORD })).rejects.toThrow("Wrong");
  });

  test("expired links, short passwords and mismatches are refused without using the link", async () => {
    const { token } = await auth.issueAdminSetupLink();
    await expect(setUp(token, "short")).rejects.toThrow("at least 10");
    await expect(setUp(token, "chosen-password-1", "different-password")).rejects.toThrow("do not match");
    expect(await auth.isSetupTokenValid(token)).toBe(true);
    await client.exec("UPDATE admin_setup_tokens SET expires_at = now() - interval '1 second'");
    await expect(setUp(token)).rejects.toThrow("expired");
  });

  test("a second admin cannot be created", async () => {
    await expect(auth.createAdminWithSetupLink({ name: "Two", email: "two@example.test" })).rejects.toThrow("admin already exists");
  });
});
