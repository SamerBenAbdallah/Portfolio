import { NextResponse } from "next/server";
import { getPublishedProjects } from "../../lib/projects/repository";
import { toArcadeProject } from "../../lib/projects/types";
import { getSiteSettings } from "../../lib/settings/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const [{ projects }, settings] = await Promise.all([getPublishedProjects(), getSiteSettings()]);
  return NextResponse.json({ projects: projects.map(toArcadeProject), settings }, { headers: { "Cache-Control": "no-store" } });
}
