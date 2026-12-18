import { isSupabaseConfigured } from "../supabase/config";
import { cache } from "react";
import { createClient } from "../supabase/server";
import { createPublicClient } from "../supabase/public";
import { unstable_cache } from "next/cache";
import { PUBLIC_CACHE_SECONDS, PUBLIC_SETTINGS_TAG } from "../portfolio-cache";
import { defaultSiteSettings, normalizeSiteSettings, type SiteSettings } from "./types";

const readPublicSettings = unstable_cache(async () => {
  const { data, error } = await createPublicClient().from("site_settings").select("content").eq("id", "main").maybeSingle();
  if (error) throw error;
  return normalizeSiteSettings(data?.content);
}, ["public-site-settings-v1"], { tags: [PUBLIC_SETTINGS_TAG], revalidate: PUBLIC_CACHE_SECONDS });

// Metadata and the page share an anonymous, cached settings read.
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  if (!isSupabaseConfigured()) return normalizeSiteSettings(defaultSiteSettings);
  try {
    return await readPublicSettings();
  } catch (error) {
    console.error("Supabase site settings fetch failed; serving safe defaults.", error);
    return normalizeSiteSettings(defaultSiteSettings);
  }
});

export async function getAdminSiteSettings() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("site_settings").select("content").eq("id", "main").maybeSingle();
  if (error) throw error;
  return normalizeSiteSettings(data?.content);
}
