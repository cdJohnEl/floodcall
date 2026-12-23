import type { Metadata, Viewport } from "next";
import "@fontsource-variable/encode-sans/wdth.css";
import "@fontsource/andika/400.css";
import "@fontsource/andika/700.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import { Header } from "@/components/Header";

export const metadata: Metadata = {
  title: { default: "FloodCall", template: "%s | FloodCall" },
  description: "FloodCall phones riverside families before a flood, in their own language, and shows officials who still needs help leaving.",
};
export const viewport: Viewport = { themeColor: "#05262c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="btn btn-main sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50">Skip to content</a>
        <Header />
        <main id="main" className="flex flex-1 flex-col">{children}</main>
      </body>
    </html>
  );
}
