# Herbal Store

An online shop for herbal products in India, with a customer site and an admin panel. Customers pay by cash on delivery or UPI QR. The admin checks UPI payments by hand, so there is no payment gateway.

Built with TypeScript, Next.js, Drizzle ORM and Neon Postgres. It is one app split into modules (a modular monolith).

## Set up

You need Node.js 22 or newer. Run these commands in this folder.

1. Install the packages:

   ```bash
   npm install
   ```

2. Fill in `.env`. Copy `.env.example` to `.env` if you don't have one yet. Set `DATABASE_URL` to your Neon connection string, and add the Clerk keys (see **Customer login** below). **Never share or commit `.env`**, because it contains your passwords and keys.

3. Create the database tables. Use an empty Neon database. If this app did not set the database up and it already has tables, the command stops without changing anything. Running it again is safe, because it only applies new changes:

   ```bash
   npm run db:migrate
   ```

4. Create the admin (see below).

5. Start the app:

   ```bash
   npm run dev
   ```

- Shop: http://localhost:3001
- Customer login (Google or email code): http://localhost:3001/login
- Admin login (email and password): http://localhost:3001/admin/login

## Customer login (Clerk)

Customers log in with **Google** or with a **6-digit code sent to their email**, using [Clerk](https://clerk.com). There are no passwords. Clerk's free plan includes both, for up to 50,000 monthly users, and the login box shows a small "Secured by Clerk" label. SMS codes are not on Clerk's free plan, so customers do not log in by mobile number.

1. Sign up at [dashboard.clerk.com](https://dashboard.clerk.com) and create an application. Turn on **Email** (verification code) and **Google**.
2. Open **API keys** and copy the **Publishable key** (`pk_…`) and the **Secret key** (`sk_…`).
3. Paste them into `.env` as `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`, then restart the app.

Until the keys are set, the shop and the admin panel still work, and the login page says customer login is not set up.

Each Clerk account gets one customer record in the database the first time it is used. Orders, the cart and payment screenshots belong to that record. The admin does not use Clerk.

**Before going live:** Clerk's development keys (`pk_test_…`) are for your computer only. For a live site, create a Clerk **production** instance for your domain. Google login then needs your own Google OAuth app. Clerk's dashboard walks you through this, and Clerk says Google apps left in "Testing" are limited to 100 users.

## Add the admin

The admin logs in at **`/admin/login`** with an email and password. Customers never use this page. They log in on the shop with Google or an email code.

Run this in a terminal:

```bash
npm run admin:create
```

It asks for a name, an email and a password of at least 10 characters. The password stays hidden while you type. Only a secure Argon2 hash of it is saved, and there is no default password. After 10 wrong passwords, login is blocked for 15 minutes.

The shop can have **only one admin**. The script and the database both enforce this. The database also stops a customer account from ever getting an email and password, so a Clerk login can never become the admin.

If you forget the password, run this. It also signs the admin out everywhere:

```bash
npm run admin:reset-password
```

## What customers see

- **My orders** has two tabs. **Active** shows orders that are still in progress. **Past orders** shows delivered and rejected orders.
- Each order shows its product pictures, total and status. **Track order** opens the step-by-step progress.
- **Buy again** puts the items from an old order back in the cart. Products that are no longer available are skipped, and the cart says so.
- **Account** shows the customer's name and number, with links to their orders.

## Before you take orders

Log in as the admin, then:

1. In **Settings**, set the shop name, WhatsApp number, UPI name and UPI QR code. Scan the uploaded QR code with your phone to check that it opens your account. Customers cannot choose UPI until a QR code is uploaded.
2. In **Products**, add each product with its pictures, MRP, selling price, stock, ingredients, directions, warnings, batch number, expiry date and manufacturer. The licence number is optional in the form.

Check which licence, labelling, tax and online selling rules apply to your products. The app does not check these for you.

## How orders work

| Payment | Steps |
| --- | --- |
| Cash on delivery | Order placed → Accepted → Shipped → Delivered and cash collected |
| UPI QR | Order placed → Payment submitted → Accepted → Shipped → Delivered |

1. For UPI, the customer places the order and then sees your QR code and the exact amount. They enter the 12-digit UTR and upload a screenshot.
2. A WhatsApp button opens your chat with the order details already typed. **WhatsApp links cannot attach files**, so the customer has to add the screenshot before sending.
3. **Find the UTR and amount in your bank or UPI app before you accept an order.** Screenshots can be faked.
4. Stock is reserved when an order is placed and added back if you reject it. Unpaid UPI orders are not cancelled automatically, so reject old ones to free their stock.
5. Orders can be rejected until they are shipped. If you received a UPI payment, the order is marked **Refund due**. Send the refund yourself, then click **Mark as refunded**. The app never moves money.

Customers cannot change their payment details after sending them, and each UTR can be used for only one order.

## Pictures

- Pictures are resized, converted to WebP and saved as base64 in the `images` table. Other queries never load that data.
- Uploads can be JPG, PNG or WebP, up to 5 MB each. A product can have up to 3 pictures.
- Product pictures are public. The QR code needs a login. Only the customer who uploaded a payment screenshot, or the admin, can open it.
- Pictures count towards your Neon storage limit, so check your usage in Neon.
- Some hosts limit upload size. For example, Vercel limits requests to about 4.5 MB, so large uploads would fail there.

## Code structure

```
src/
  app/          Pages and form actions
  components/   Shared page parts
  modules/
    auth/       Clerk customers, admin password login and sessions
    catalog/    Products and stock
    cart/       Shopping cart
    orders/     Checkout and order steps
    payments/   UTR, payment status and the WhatsApp link
    media/      Base64 pictures and who can see them
    settings/   Shop name, WhatsApp number and QR code
  shared/       Database connection and small helpers
drizzle/        Database migrations
scripts/        Admin setup, migrations and local test mode
tests/          Automated tests
```

App code and other modules can only use a module through its `index.ts`. The exception is `schema.ts` files, which can import each other for foreign keys. `tests/architecture.test.ts` checks this. Scripts and tests can import a module's internal files.

Prices are stored in whole paise, so there are no rounding errors.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app with the database in `.env` |
| `npm run dev:local` | Starts the app at http://localhost:3001 with a temporary test database and sample products. It never uses Neon, and its data is lost when it stops. The test admin login is in `scripts/dev-local.ts`. Customer login still needs the Clerk keys. |
| `npm run build`, then `npm start` | Builds and runs the production version. Use HTTPS when it is online, because production login cookies need it. |
| `npm test` | Runs the tests on an in-memory database, never on Neon |
| `npm run typecheck` | Checks the TypeScript types |
| `npm run db:generate` | Creates a migration after you change a `schema.ts` file |
| `npm run db:migrate` | Applies new migrations to the database in `.env` |
| `npm run admin:create` | Creates the admin |
| `npm run admin:reset-password` | Changes the admin password |

## If the database does not connect

"Could not find the database address" (`ENOTFOUND` or `EREFUSED`) means your computer or network cannot look up the Neon address. Check the URL first. Some home routers refuse to look up database addresses. You can fix that in one of these ways:

- Set `DATABASE_DNS_SERVERS="1.1.1.1,1.0.0.1"` in `.env`. The app then looks up only the database address through Cloudflare's DNS. Everything else, including your computer's settings, stays the same. The connection stays encrypted and Neon's certificate is still checked.
- Use another network, such as a mobile hotspot.
- Change your computer's or router's DNS to `1.1.1.1`.

Port 5432 must also be open.

## Not included

Online payment gateways, automatic refunds, delivery charges, GST invoices, SMS messages, saved addresses, and order cancellation by customers.
