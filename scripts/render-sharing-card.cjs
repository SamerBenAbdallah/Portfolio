// Render a lightweight, 1200 × 630 social card using existing portfolio assets.
// Run with Node; Sharp is already an optional dependency of Next.js.
const path = require("node:path");
const { createRequire } = require("node:module");
const project = path.resolve(__dirname, "..");
const sharp = createRequire(require.resolve("next/package.json"))("sharp");

async function main() {
  const cabinet = (await sharp(path.join(project, "public/assets/arcade/player01-intro.webp")).png().toBuffer()).toString("base64");
  const mascot = (await sharp(path.join(project, "public/assets/arcade/player01-mascot.webp")).png().toBuffer()).toString("base64");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="base" x2="1" y2="1"><stop stop-color="#201c43"/><stop offset="1" stop-color="#080d1b"/></linearGradient>
    <pattern id="grid" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M42 0H0V42" fill="none" stroke="#99b4ff" stroke-opacity=".10"/><circle cx="0" cy="0" r="1.2" fill="#a7c5fa" fill-opacity=".3"/></pattern>
    <clipPath id="frame"><rect x="570" y="30" width="600" height="570" rx="18"/></clipPath>
    <linearGradient id="fade"><stop stop-color="#11182c" stop-opacity=".1"/><stop offset="1" stop-color="#11182c" stop-opacity="0"/></linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#base)"/><rect width="1200" height="630" fill="url(#grid)"/>
  <rect x="570" y="30" width="600" height="570" rx="18" fill="#0c1426" stroke="#304765" stroke-width="2"/>
  <g clip-path="url(#frame)"><image x="570" y="30" width="600" height="570" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/png;base64,${cabinet}"/><rect x="570" y="30" width="600" height="570" fill="url(#fade)"/></g>
  <text x="870" y="342" text-anchor="middle" font-family="Arial,sans-serif" font-size="32" font-weight="900" letter-spacing="2" fill="#6deaff">PRESS START</text>
  <image x="52" y="45" width="83" height="83" xlink:href="data:image/png;base64,${mascot}"/>
  <text x="149" y="92" font-family="Arial,sans-serif" font-size="22" letter-spacing="4" font-weight="bold" fill="#60e7f1">PLAYER 01</text>
  <rect x="56" y="176" width="48" height="5" fill="#ff70bf"/>
  <text font-family="Arial,sans-serif" font-weight="900" font-size="61" fill="#f6f8ff" letter-spacing="-1"><tspan x="54" y="252">SAMER BEN</tspan><tspan x="54" y="324">ABDALLAH</tspan></text>
  <text x="56" y="379" font-family="Arial,sans-serif" font-size="23" font-weight="700" fill="#6deaff">GRAPHIC &amp; MOTION DESIGNER</text>
  <text x="56" y="427" font-family="Arial,sans-serif" font-size="23" fill="#c3d0e5">Creative portfolio</text>
  <rect x="56" y="481" width="204" height="55" rx="8" fill="#ff68b4"/><text x="158" y="515" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" font-weight="900" fill="#180f29">EXPLORE WORK →</text>
  <text x="56" y="580" font-family="Arial,sans-serif" font-size="14" fill="#9eb2ca" letter-spacing="1">SAMERBENABDALLAH.VERCEL.APP</text>
</svg>`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true, quality: 92 }).toFile(path.join(project, "public/og-player01.png"));
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
