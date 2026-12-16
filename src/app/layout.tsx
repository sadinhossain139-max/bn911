import type { Metadata, Viewport } from "next";
import {
  Noto_Sans_Bengali,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from "next/font/google";

import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-bengali",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://bn911.com"
  ),
  title: "BN911 — বাংলাদেশ অনলাইন গেমিং ও সিমলেস BDT ওয়ালেট",
  description:
    "BN911 বাংলাদেশ অনলাইন গেমিং পোর্টাল — bKash ও Nagad-এর মাধ্যমে দ্রুত BDT ডিপোজিট ও উত্তোলন।",
  openGraph: {
    title: "BN911 — বাংলাদেশ অনলাইন গেমিং ও সিমলেস BDT ওয়ালেট",
    description:
      "BN911 বাংলাদেশ অনলাইন গেমিং পোর্টাল — bKash ও Nagad-এর মাধ্যমে দ্রুত BDT ডিপোজিট ও উত্তোলন।",
    type: "website",
    images: [
      {
        url: "/assets/og-bn911.png",
        width: 1200,
        height: 630,
        alt: "BN911 — Bangladesh Online Gaming Portal",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BN911 — বাংলাদেশ অনলাইন গেমিং ও সিমলেস BDT ওয়ালেট",
    description:
      "BN911 বাংলাদেশ অনলাইন গেমিং পোর্টাল — bKash ও Nagad-এর মাধ্যমে দ্রুত BDT ডিপোজিট ও উত্তোলন।",
    images: ["/assets/og-bn911.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#063634",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bn"
      className={`${notoSansBengali.variable} ${plusJakartaSans.variable} ${spaceGrotesk.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-[100dvh] w-full overflow-x-clip bg-background font-sans text-foreground antialiased scrollbar-thin">
        {children}
      </body>
    </html>
  );
}
