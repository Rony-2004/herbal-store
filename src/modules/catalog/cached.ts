import { unstable_cache } from "next/cache";
import { CACHE_SECONDS, CACHE_TAGS } from "@/shared/cache-tags";
import { getProduct, listCategories, listProducts } from "./service";

/*
 * Cached copies of the public shop pages' data, so most visits skip the
 * database. They only work inside the running app, so the services stay
 * uncached for scripts and tests. Anything with a customer's own data is
 * never cached.
 */
const options = { tags: [CACHE_TAGS.catalog], revalidate: CACHE_SECONDS };

export const listProductsCached = unstable_cache(listProducts, ["catalog:list"], options);

export const listCategoriesCached = unstable_cache(listCategories, ["catalog:categories"], options);

/** Dates are left out, because cached data is stored as JSON and dates would come back as text. */
export const getProductCached = unstable_cache(
  async (id: string) => {
    const product = await getProduct(id);
    if (!product) return null;
    const { createdAt: _created, deletedAt: _deleted, ...rest } = product;
    return rest;
  },
  ["catalog:product"],
  options,
);
