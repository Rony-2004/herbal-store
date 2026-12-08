/** An expected failure whose message is safe to show to the user. */
export class AppError extends Error {
  override name = "AppError";
}

/** Drizzle wraps driver errors, so the Postgres code can be on `cause`. */
export function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  while (current instanceof Error) {
    if ("code" in current && current.code === "23505") return true;
    current = current.cause;
  }
  return false;
}
