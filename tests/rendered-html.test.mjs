import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const asset = (path) => new URL(`../public${path}`, import.meta.url);

test("the production Next.js homepage renders the current arcade and three-level portfolio shell", async () => {
  const html = await read(".next/server/app/index.html");
  assert.match(html, /Samer Ben Abdallah — Graphic &amp; Motion Designer/i);
  assert.match(html, /Press start to enter the portfolio/i);
  assert.match(html, /PLAYER 1 \/\/ INSERT COIN/i);
  assert.match(html, /player01-intro\.webp/);
  assert.match(html, /player01-intro-mobile\.webp/);
  assert.match(html, /samer-profile\.webp/);
  assert.match(html, /player-stats-heading/);
  assert.match(html, /inventory-heading/);
  assert.match(html, /1 of 3 hearts unlocked/);
  assert.match(html, /Filter projects/);
  assert.match(html, /SEND MESSAGE/);
  assert.match(html, /THANKS FOR PLAYING/);
  assert.match(html, /ClickPixelBurst[^" ]*layer/);
  assert.match(html, /pixel-arrow-cursor-144\.png/);
  assert.match(html, /arcade-boot-pixels/);
  assert.match(html, /aria-label="Starting arcade"/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/i);
});

test("the cached public portfolio payload includes published real projects and usable local media", async () => {
  const payload = JSON.parse(await read(".next/server/app/api/portfolio.body"));
  assert.ok(Array.isArray(payload.projects));
  assert.ok(payload.projects.some((project) => project.kind === "graphic"));
  assert.ok(payload.projects.some((project) => project.kind === "motion"));
  assert.ok(payload.projects.some((project) => project.slug === "khanfes-danfes"));
  assert.ok(payload.settings.profile.stats.length > 0);
  const paths = payload.projects.flatMap((project) => [
    project.thumbnail, project.poster,
    ...(project.images ?? []).map((item) => item.src),
    ...(project.videos ?? []).flatMap((item) => [item.src, item.poster]),
  ]).filter((path) => typeof path === "string" && path.startsWith("/assets/"));
  await Promise.all([...new Set(paths)].map((path) => access(asset(path))));
});

test("the optimized cursor and brand mark are small and HUD icons are shipped", async () => {
  const [cursor, brand] = await Promise.all([
    stat(asset("/assets/arcade/icons/pixel-arrow-cursor-144.png")),
    stat(asset("/assets/arcade/v3/samer-mark-160.webp")),
  ]);
  assert.ok(cursor.size < 12_000, "cursor should not cost a large artwork download");
  assert.ok(brand.size < 18_000, "navbar mark should stay lightweight");
  await Promise.all(["star", "bolt", "heart", "crown"].map((name) => access(asset(`/assets/arcade/icons/hud-${name}.svg`))));
});

test("the app retains guarded public reads and a validated same-site contact form", async () => {
  const [repository, settings, contact, projectsMigration, contactMigration] = await Promise.all([
    read("app/lib/projects/repository.ts"),
    read("app/api/admin/settings/route.ts"),
    read("app/api/contact/route.ts"),
    read("supabase/migrations/202609160001_portfolio_cms.sql"),
    read("supabase/migrations/202609170002_contact_messages.sql"),
  ]);
  assert.match(repository, /\.eq\("published", true\)/);
  assert.match(repository, /\.order\("display_order"/);
  assert.match(settings, /requirePortfolioAdmin\(/);
  assert.match(settings, /revalidatePath\("\/api\/portfolio"\)/);
  assert.match(contact, /from\("contact_messages"\)\.insert/);
  assert.match(contact, /message\.length < 10/);
  assert.match(projectsMigration, /enable row level security/i);
  assert.match(contactMigration, /enable row level security/i);
});
