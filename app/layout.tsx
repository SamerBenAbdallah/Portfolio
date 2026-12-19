import type { Metadata } from "next";
import "./globals.css";
import { getSiteSettings } from "./lib/settings/repository";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const metadataBase = new URL("https://samerbenabdallah.vercel.app");
  const image = settings.branding.socialImageUrl;
  const favicon = ["/assets/arcade/v3/samer-mark-transparent.png", "/assets/arcade/v3/samer-mark-transparent.webp"].includes(settings.branding.faviconUrl)
    ? "/assets/arcade/v3/samer-mark-160.webp"
    : settings.branding.faviconUrl;

  return {
    title: settings.branding.siteTitle,
    description: settings.branding.metaDescription,
    metadataBase,
    icons: { icon: favicon },
    openGraph: {
      title: settings.branding.siteTitle,
      description: settings.branding.metaDescription,
      images: image ? [{ url: image, alt: settings.branding.siteTitle }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: settings.branding.siteTitle,
      description: settings.branding.metaDescription,
      images: image ? [image] : undefined,
    },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
