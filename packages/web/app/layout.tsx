import type { Metadata } from "next";
import "./globals.css";
import { WorkspaceBar } from "@/components/WorkspaceBar";
import { Ribbon } from "@/components/Ribbon";
import { StatusBar } from "@/components/StatusBar";

export const metadata: Metadata = {
  title: "Configuration Manager Console",
  description: "SCCM Simulator - novatide.local",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="console-shell">
          <Ribbon />
          <WorkspaceBar />
          <main className="console-main">{children}</main>
          <StatusBar />
        </div>
      </body>
    </html>
  );
}