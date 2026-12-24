"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Monitor, Package, Activity, Settings } from "lucide-react";

export function WorkspaceBar() {
  const pathname = usePathname();
  const assetsActive = pathname.startsWith("/assets");

  return (
    <nav className="workspace">
      <Link href="/assets/devices" className={`ws-btn ${assetsActive ? "active" : ""}`}>
        <Monitor size={20} />
        <span>{"Assets and\nCompliance"}</span>
      </Link>
      <button className="ws-btn" disabled title="Arrives in P3">
        <Package size={20} />
        <span>{"Software\nLibrary"}</span>
      </button>
      <button className="ws-btn" disabled title="Arrives in P3">
        <Activity size={20} />
        <span>Monitoring</span>
      </button>
      <button className="ws-btn" disabled title="Arrives in P1">
        <Settings size={20} />
        <span>Administration</span>
      </button>
    </nav>
  );
}