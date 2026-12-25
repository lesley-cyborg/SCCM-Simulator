"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Monitor, Folder, Server } from "lucide-react";

const nodes = [
  { label: "Devices", href: "/assets/devices", icon: Monitor },
  { label: "Device Collections", href: "/assets/collections", icon: Folder },
];

export function TreePane() {
  const pathname = usePathname();

  return (
    <aside className="tree">
      <div className="tree-title">Assets and Compliance</div>
      <div className="tree-root">
        <Server size={14} /> novatide.local
      </div>
      <ul>
        {nodes.map((node) => (
          <li key={node.href}>
            <Link href={node.href} className={`tree-node ${pathname === node.href ? "active" : ""}`}>
              <ChevronRight size={12} />
              <node.icon size={14} />
              {node.label}
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}