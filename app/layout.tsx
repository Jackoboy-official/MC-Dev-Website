import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk, Space_Mono } from "next/font/google";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { HideOnAdmin } from "@/components/site/HideOnAdmin";
import { AuthProvider } from "@/lib/auth/AuthProvider";
import { CartProvider } from "@/lib/cart/CartProvider";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken",
  display: "swap",
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-space-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://mcdev.store"),
  title: {
    default: "MC Dev Store — The Zero-Fee Minecraft Marketplace",
    template: "%s · MC Dev Store",
  },
  description:
    "Buy and sell Minecraft plugins, mods, 3D models, and modpacks — and hire verified developers. Creators keep 100% of every sale. Zero platform fees, forever.",
  openGraph: {
    type: "website",
    siteName: "MC Dev Store",
    title: "MC Dev Store — The Zero-Fee Minecraft Marketplace",
    description:
      "Sell plugins, hire developers, and grow your Minecraft business — keeping 100% of every sale.",
    url: "https://mcdev.store",
  },
  twitter: {
    card: "summary_large_image",
    title: "MC Dev Store — The Zero-Fee Minecraft Marketplace",
    description: "The marketplace where Minecraft developers keep every cent.",
  },
};

export const viewport: Viewport = {
  themeColor: "#101010",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${hanken.variable} ${spaceMono.variable}`}
    >
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only rounded-lg bg-grove-500 px-4 py-2 font-semibold text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100]"
        >
          Skip to content
        </a>
        <AuthProvider>
          <CartProvider>
            <HideOnAdmin>
              <Nav />
            </HideOnAdmin>
            <main id="main" className="flex-1">{children}</main>
            <HideOnAdmin>
              <Footer />
            </HideOnAdmin>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
