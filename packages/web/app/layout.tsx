import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SCCM Simulator Console",
  description: "Configuration Manager Simulator",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
