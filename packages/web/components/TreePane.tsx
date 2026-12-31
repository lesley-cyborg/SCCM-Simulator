"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Monitor, Folder, Server, Map, Network, Settings2, FileText, Activity, Package, Send, Download, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Shield } from "lucide-react";
import { Disc, ListTree } from "lucide-react";

interface TreeNode {
  label: string;
  href: string;
  icon: LucideIcon;
}

const TREES: Record<string, { title: string; nodes: TreeNode[] }> = {
  assets: {
      title: "Assets and Compliance",
      nodes: [
        { label: "Devices", href: "/assets/devices", icon: Monitor },
        { label: "Users", href: "/assets/users", icon: Users },
        { label: "Device Collections", href: "/assets/collections", icon: Folder },
        { label: "User Collections", href: "/assets/user-collections", icon: Folder },
        { label: "Compliance Settings", href: "/assets/compliance", icon: Shield }, // ADD THIS
      ],
  },
  administration: {
    title: "Administration",
    nodes: [
      { label: "Boundaries", href: "/administration/boundaries", icon: Map },
      { label: "Boundary Groups", href: "/administration/boundary-groups", icon: Network },
      { label: "Client Settings", href: "/administration/client-settings", icon: Settings2 },
    ],
  },
  monitoring: {
    title: "Monitoring",
    nodes: [
      { label: "Client Status", href: "/monitoring/client-status", icon: Activity },
      { label: "Logs", href: "/monitoring/logs", icon: FileText },
      { label: "Deployments", href: "/monitoring/deployments", icon: Send }, // Add this line (import Send from lucide-react at the top)
    ],
  },
  software: {
      title: "Software Library",
      nodes: [
        { label: "Applications", href: "/software/applications", icon: Package },
        { label: "Software Updates", href: "/software/updates", icon: Download }, // Import Download from lucide-react
      ],
  },
  osd: {
    title: "Operating System Deployment",
    nodes: [
      { label: "Task Sequences", href: "/osd/task-sequences", icon: ListTree },
      { label: "PXE Deployments", href: "/monitoring/pxe", icon: Disc },
    ],
  },





};

export function TreePane() {
  const pathname = usePathname();
  const workspace = pathname.split("/")[1] ?? "assets";
  const tree = TREES[workspace] ?? TREES.assets;

  return (
    <aside className="tree">
      <div className="tree-title">{tree.title}</div>
      <div className="tree-root">
        <Server size={14} /> novatide.local
      </div>
      <ul>
        {tree.nodes.map((node) => (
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