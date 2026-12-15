import type { Metadata, Viewport } from "next";
import { Nav } from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = { title: "TradeDesk AI", description: "Market intelligence dashboard" };
export const viewport: Viewport = { themeColor: "#0b0e14" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen text-sm antialiased">
        <Nav />
        {children}
      </body>
    </html>
  );
}
