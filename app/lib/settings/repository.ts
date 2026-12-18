import { isSupabaseConfigured } from "../supabase/config";
import { cache } from "react";
import { createClient } from "../supabase/server";
import { defaultSiteSettings, normalizeSiteSettings, type SiteSettings } from "./types";

// Metadata and the page share the same settings read during a server render.
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  if (!isSupabaseConfigured()) return normalizeSiteSettings(defaultSiteSettings);
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("site_settings").select("content").eq("id", "main").maybeSingle();
    if (error) throw error;
    return normalizeSiteSettings(data?.content);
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
