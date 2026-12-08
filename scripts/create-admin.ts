import { spawn } from "node:child_process";
import { parseArgs } from "node:util";
import { ZodError } from "zod";
import { SETUP_LINK_MINUTES, createAdminWithSetupLink, issueAdminSetupLink } from "@/modules/auth/service";
import { closeDb } from "@/shared/db";
import { AppError } from "@/shared/errors";

/**
 * Sets up the one admin account without typing a password in the terminal.
 *
 *   npm run admin:create -- --name "Your name" --email you@example.com
 *   npm run admin:reset-password
 *
 * Both print a one-time link. Open it in the browser to choose the password.
 * Add --open to open the page in your browser straight away instead of
 * printing the link, for example: npm run admin:reset-password -- --open
 */
const { values } = parseArgs({
  options: {
    name: { type: "string" },
    email: { type: "string" },
    "reset-password": { type: "boolean" },
    open: { type: "boolean" },
  },
});

const appUrl = (process.env.APP_URL ?? "http://localhost:3001").replace(/\/+$/, "");

/** Neon can drop an idle connection. A failed attempt changes nothing, so it is safe to try again. */
async function withRetry<T>(work: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await work();
    } catch (error) {
      if (error instanceof AppError || error instanceof ZodError || attempt === 3) throw error;
      console.log(`The database connection dropped. Trying again (${attempt + 1} of 3)…`);
      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }
  }
}

/** Opens the page in the default browser, so the link never has to be copied or shown. */
function openInBrowser(url: string): Promise<boolean> {
  const [command, args] =
    process.platform === "win32"
      ? ["rundll32", ["url.dll,FileProtocolHandler", url]]
      : [process.platform === "darwin" ? "open" : "xdg-open", [url]];
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: "ignore", detached: true });
    child.on("error", () => resolve(false));
    child.on("spawn", () => {
      child.unref();
      resolve(true);
    });
  });
}

async function deliverLink(token: string, intro: string) {
  if (!values.open) return printLink(token, intro);
  const opened = await openInBrowser(`${appUrl}/admin/setup?token=${token}`);
  console.log(`\n${intro}`);
  console.log(
    opened
      ? `\nThe password page is opening in your browser. It works once, for ${SETUP_LINK_MINUTES} minutes.\n`
      : "\nCould not open your browser. Run the same command without --open to see the link.\n",
  );
}

function printLink(token: string, intro: string) {
  console.log(`\n${intro}`);
  console.log(`\nOpen this link in your browser to choose your password (it works once, for ${SETUP_LINK_MINUTES} minutes):\n`);
  console.log(`  ${appUrl}/admin/setup?token=${token}\n`);
  console.log("Do not share this link. Anyone who opens it can set the admin password.\n");
}

/** Only the plain reason is printed. Raw database errors can include the values that were being saved. */
function reasonOf(error: unknown): string {
  let current: unknown = error;
  let message = "Unknown error";
  while (current instanceof Error) {
    message = current.message.split("\n")[0] ?? message;
    current = current.cause;
  }
  return message;
}

async function main() {
  if (values["reset-password"]) {
    const { email, token } = await withRetry(() => issueAdminSetupLink());
    await deliverLink(token, `New password link for the admin (${email}). The old password works until you use it.`);
    return;
  }
  if (!values.name || !values.email) {
    throw new AppError('Give the admin\'s name and email, like this:\n  npm run admin:create -- --name "Your name" --email you@example.com');
  }
  const token = await withRetry(() => createAdminWithSetupLink({ name: values.name, email: values.email }));
  await deliverLink(token, `Admin created for ${values.email.trim().toLowerCase()}.`);
}

main()
  .catch((error: unknown) => {
    if (error instanceof AppError) console.error(error.message);
    else if (error instanceof ZodError) console.error(error.issues[0]?.message);
    else console.error(`Could not finish: ${reasonOf(error)}\nCheck DATABASE_URL and your connection, then try again.`);
    process.exitCode = 1;
  })
  .finally(closeDb);
