import { unstable_cache } from "next/cache";
import { CACHE_SECONDS, CACHE_TAGS } from "@/shared/cache-tags";
import { getSettings } from "./service";

/** Read on almost every page, and only changed in Settings, so it is cached. */
export const getSettingsCached = unstable_cache(getSettings, ["settings"], {
  tags: [CACHE_TAGS.settings],
  revalidate: CACHE_SECONDS,
});
