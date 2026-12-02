import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import "./globals.css";
import QueryProviders from "@/providers/QueryProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { CartProvider } from "@/providers/CartProvider";
import { WishlistProvider } from "@/providers/WishlistProvider";
import { Toaster } from "@/components/ui/sonner";
import FloatingChatbot from "@/components/modules/Chatbot/FloatingChatbot";
import SmoothScroll from "@/components/shared/SmoothScroll";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Mostly used in the admin dashboard (numbers, codes): not preloaded on every
// storefront page, it still loads wherever it is used
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

// Browser UI (mobile address bar) in the brand colours
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#111111" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

const SITE_DESCRIPTION =
  "Shop the latest clothing, jeans, t-shirts, sneakers & more for men, women and kids, delivered across Bangladesh.";

export const metadata: Metadata = {
  // Relative image and canonical URLs on every page resolve against this.
  // No canonical here: a page inherits it, so each page sets its own.
  metadataBase: new URL(SITE_URL),
  title: "Flexy - Your Trusted Online Clothing Store in Bangladesh",
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    title: "Flexy - Your Trusted Online Clothing Store in Bangladesh",
    description: SITE_DESCRIPTION,
    images: [{ url: "/mainlogo.jpeg", alt: SITE_NAME }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  icons: {
    icon: "/mainlogo.jpeg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${geistSans.variable} ${geistMono.variable} ${playfairDisplay.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          disableTransitionOnChange
        >
          <QueryProviders>
            <CartProvider>
              <WishlistProvider>
                <SmoothScroll>
                  {children}
                  <FloatingChatbot />
                  <Toaster richColors position="top-right" />
                </SmoothScroll>
              </WishlistProvider>
            </CartProvider>
          </QueryProviders>
        </ThemeProvider>
      </body>
    </html>
  );
}

