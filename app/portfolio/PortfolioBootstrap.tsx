"use client";

import { useEffect, useState } from "react";
import { defaultSiteSettings, type SiteSettings } from "../lib/settings/types";
import type { ArcadeProject } from "../lib/projects/types";
import { ArcadePortfolio } from "./ArcadePortfolio";

type PortfolioPayload = { projects: ArcadeProject[]; settings: SiteSettings };

export function PortfolioBootstrap() {
  const [payload, setPayload] = useState<PortfolioPayload | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    const timer = window.setTimeout(() => controller.abort(), 12000);
    async function loadPortfolio() {
      try {
        const response = await fetch("/api/portfolio", { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("Portfolio data unavailable");
        const data = await response.json() as PortfolioPayload;
        if (!Array.isArray(data.projects) || !data.settings) throw new Error("Invalid portfolio response");
        if (!disposed) setPayload(data);
      } catch {
        // If the data request fails, keep the original offline portfolio available.
        if (disposed) return;
        const [{ localProjects }, { toArcadeProject }] = await Promise.all([import("../data/local-projects"), import("../lib/projects/types")]);
        if (!disposed) setPayload({ projects: localProjects.map(toArcadeProject), settings: defaultSiteSettings });
      } finally {
        window.clearTimeout(timer);
      }
    }
    void loadPortfolio();
    return () => { disposed = true; controller.abort(); window.clearTimeout(timer); };
  }, []);

  return <ArcadePortfolio projects={payload?.projects ?? []} settings={payload?.settings ?? defaultSiteSettings} dataReady={payload !== null} />;
}
