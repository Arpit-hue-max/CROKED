import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#09090b",
};

export const metadata: Metadata = {
  title: "CROOKED — ML-Powered Indian Stock Market Analytics",
  description:
    "ML-powered stock trend analysis for NSE and BSE Indian equities, F&O, and commodities. Features XGBoost + LSTM ensemble predictions, FII/DII institutional flow tracking, real-time sentiment analysis, and technical indicators.",
  keywords: ["Indian stock market", "NSE", "BSE", "stock prediction", "ML analytics", "FII DII", "NIFTY 50", "SENSEX", "technical analysis", "XGBoost", "LSTM", "CROOKED"],
  authors: [{ name: "CROOKED" }],
  openGraph: {
    title: "CROOKED — Indian Stock Market ML Analytics",
    description: "ML-powered stock trend forecasting for NSE and BSE equities, F&O, and commodities.",
    type: "website",
    locale: "en_IN",
    siteName: "CROOKED",
  },
  twitter: {
    card: "summary_large_image",
    title: "CROOKED — Indian Stock Market ML Analytics",
    description: "ML-powered stock trend forecasting for NSE and BSE equities, F&O, and commodities.",
  },
  robots: {
    index: true,
    follow: true,
  },
  other: {
    "application-name": "CROOKED",
    "msapplication-TileColor": "#09090b",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#09090b] text-zinc-100 selection:bg-amber-500/30 selection:text-amber-200">
        {children}
      </body>
    </html>
  );
}
