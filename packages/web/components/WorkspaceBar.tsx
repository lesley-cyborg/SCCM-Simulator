"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Monitor, Package, Activity, Settings } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface WorkspaceItem {
  href: string;
  label: string;
  icon: LucideIcon;
  match: string;
  disabled: boolean;
  title?: string;
}

export function WorkspaceBar() {
  const pathname = usePathname();

  const items: WorkspaceItem[] = [
    { href: "/assets/devices", label: "Assets and\nCompliance", icon: Monitor, match: "/assets", disabled: false },
    { href: "/software", label: "Software\nLibrary", icon: Package, match: "/software", disabled: true, title: "Arrives in P3" },
    { href: "/monitoring/client-status", label: "Monitoring", icon: Activity, match: "/monitoring", disabled: true, title: "Arrives later in P1" },
    { href: "/administration/boundaries", label: "Administration", icon: Settings, match: "/administration", disabled: false },
  ];

  return (
    <nav className="workspace">
      {items.map((item) =>
        item.disabled ? (
          <button key={item.href} className="ws-btn" disabled title={item.title}>
            <item.icon size={20} />
            <span>{item.label}</span>
          </button>
        ) : (
          <Link
            key={item.href}
            href={item.href}
            className={`ws-btn ${pathname.startsWith(item.match) ? "active" : ""}`}
          >
            <item.icon size={20} />
            <span>{item.label}</span>
          </Link>
        )
      )}
    </nav>
  );
}