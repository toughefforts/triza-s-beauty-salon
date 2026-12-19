import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import { BUSINESS_CONFIG } from "@/config/business";
import { getBeautySalonJsonLd } from "@/lib/schema";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileActionBar } from "@/components/layout/MobileActionBar";
import { IntroExperience } from "@/components/intro/IntroExperience";
import { ScrollReset } from "@/components/layout/ScrollReset";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(BUSINESS_CONFIG.siteUrl),
  title: {
    default: "Triza’s Beauty Salon | Beauty & Hair Salon in Jersey City, NJ",
    template: "%s | Triza’s Beauty Salon",
  },
  description:
    "Discover hair styling, eyebrow threading, facials, nail care and waxing at Triza’s Beauty Salon in Jersey City, NJ. Explore services and book your appointment.",
  icons: {
    icon: [
      { url: "/images/brand/trizas-monogram-icon-32.png?v=2", sizes: "32x32", type: "image/png" },
      { url: "/images/brand/trizas-monogram-icon-192.png?v=2", sizes: "192x192", type: "image/png" },
      { url: "/images/brand/trizas-monogram-favicon.png?v=2", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/images/brand/trizas-monogram-icon-32.png?v=2",
    apple: [
      { url: "/images/brand/trizas-apple-touch-icon.png?v=2", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const salonJsonLd = getBeautySalonJsonLd();

  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(window.location.pathname==="/"&&!sessionStorage.getItem("trizas_intro_played")&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.introPending="true";}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#F9F6F0] text-[#24201D] font-sans">
        <ScrollReset />
        <IntroExperience />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:bg-[#49260F] focus:text-[#F9F6F0] focus:px-4 focus:py-2 focus:text-xs focus:uppercase focus:tracking-widest"
        >
          Skip to main content
        </a>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(salonJsonLd) }}
        />

        <Header />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer />
        <MobileActionBar />
      </body>
    </html>
  );
}
