import dns, { type LookupAddress } from "node:dns";

/**
 * Looks up ONE host name through the given DNS servers (for example Cloudflare's
 * 1.1.1.1) instead of the computer's normal DNS. Every other name still uses the
 * normal DNS.
 *
 * Some home routers refuse to look up database addresses. The connection itself
 * is unchanged: it stays encrypted and the certificate is still checked against
 * the real host name, so a wrong address cannot pretend to be the database.
 */
export function lookUpHostThrough(hostname: string, servers: string[]): void {
  const marker = Symbol.for("herbal-store.database-dns");
  const state = globalThis as unknown as Record<symbol, string | undefined>;
  // Dev reloads run this again. Only patch once per host.
  if (state[marker] === hostname) return;
  state[marker] = hostname;

  const resolver = new dns.Resolver({ timeout: 5_000, tries: 2 });
  resolver.setServers(servers);
  const target = hostname.toLowerCase();
  const normalLookup = dns.lookup;

  // Node's sockets call dns.lookup with several argument shapes. Only the
  // database host is answered here. Everything else goes to the normal lookup.
  const lookup = (host: string, options: unknown, callback?: unknown) => {
    const done = (typeof options === "function" ? options : callback) as (
      error: NodeJS.ErrnoException | null,
      address: string | LookupAddress[],
      family?: number,
    ) => void;
    if (host.toLowerCase() !== target) {
      return (normalLookup as (...args: unknown[]) => void)(host, options, callback);
    }
    const wantsAll = typeof options === "object" && options !== null && (options as { all?: boolean }).all === true;
    resolver.resolve4(host, (error, addresses) => {
      if (error || addresses.length === 0) {
        done(error ?? Object.assign(new Error(`No address found for ${host}`), { code: "ENOTFOUND" }), wantsAll ? [] : "");
        return;
      }
      if (wantsAll) done(null, addresses.map((address) => ({ address, family: 4 })));
      else done(null, addresses[0]!, 4);
    });
  };
  dns.lookup = lookup as typeof dns.lookup;
}
