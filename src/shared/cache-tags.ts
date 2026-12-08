/**
 * Names for cached shop data. A page reads the cached copy, and any change to
 * that data refreshes it straight away with updateTag(tag).
 */
export const CACHE_TAGS = {
  /** Products, categories, prices and stock. */
  catalog: "catalog",
  /** Shop name, WhatsApp number and UPI QR code. */
  settings: "settings",
} as const;

/** A safety net: cached data is never older than this, even if a refresh is missed. */
export const CACHE_SECONDS = 300;
