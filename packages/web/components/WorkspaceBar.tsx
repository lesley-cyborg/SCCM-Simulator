"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { Monitor, Package, Activity, Settings, BarChart3, Disc, AlertTriangle } from "lucide-react";
// ...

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
    { href: "/software/applications", label: "Software\nLibrary", icon: Package, match: "/software", disabled: false },
    { href: "/content/contents", label: "Content\nLibrary", icon: Package, match: "/content", disabled: false },
    { href: "/monitoring/client-status", label: "Monitoring", icon: Activity, match: "/monitoring", disabled: false },
    { href: "/administration/boundaries", label: "Administration", icon: Settings, match: "/administration", disabled: false },
    { href: "/reporting", label: "Reporting", icon: BarChart3, match: "/reporting", disabled: false },
    { href: "/scenarios", label: "Scenarios", icon: AlertTriangle, match: "/scenarios", disabled: false },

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