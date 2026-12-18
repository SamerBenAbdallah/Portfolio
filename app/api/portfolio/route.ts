import { NextResponse } from "next/server";
import { getPublishedProjects } from "../../lib/projects/repository";
import { toArcadeProject } from "../../lib/projects/types";
import { getSiteSettings } from "../../lib/settings/repository";

export const revalidate = 300;

export async function GET() {
  const [{ projects }, settings] = await Promise.all([getPublishedProjects(), getSiteSettings()]);
  // The Next.js route/data cache is invalidated by the CMS. Avoid an unrelated
  // browser cache TTL so fresh admin edits can be seen on the next visit.
  return NextResponse.json({ projects: projects.map(toArcadeProject), settings });
}
