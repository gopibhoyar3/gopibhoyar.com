import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import DevCacheClearer from "@/components/DevCacheClearer";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

// ─── SEO metadata ───────────────────────────────────────────────────────────

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://example.com";

const TITLE = "Gopi Bhoyar";
const DESCRIPTION =
  "Get a free PDF listing overlooked companies where job seekers face less competition. " +
  "Enter your email and we'll send it straight to your inbox — no spam, no cost.";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: TITLE,
    template: `%s | ${APP_NAME}`,
  },
  description: DESCRIPTION,
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    url: APP_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#070711",
};

// ─── Root layout ────────────────────────────────────────────────────────────

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body className="font-sans antialiased">
        {children}
        {process.env.NODE_ENV === "development" && <DevCacheClearer />}
      </body>
    </html>
  );
}
