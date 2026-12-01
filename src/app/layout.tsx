import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
});

// BDO Grotesk (SIL OFL, github.com/LCTipografi/BDO-Grotesk), self-hosted.
const bdo = localFont({
  variable: "--font-bdo",
  display: "swap",
  src: [
    { path: "./fonts/BDOGrotesk-Light.woff2", weight: "300", style: "normal" },
    { path: "./fonts/BDOGrotesk-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/BDOGrotesk-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/BDOGrotesk-Bold.woff2", weight: "700", style: "normal" },
  ],
});

const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

export const metadata: Metadata = {
  title: "Marvin Zhai",
  description: "Software engineer & designer building thoughtful digital experiences.",
};

export const viewport: Viewport = { themeColor: "#0D0D0D" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${cormorant.variable} ${bdo.variable} ${dmMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
