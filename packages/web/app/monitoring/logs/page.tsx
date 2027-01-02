"use client";

import { useState, useEffect } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface LogEntry {
  id: string;
  deviceId: string | null;
  device: { name: string } | null;
  component: string;
  level: string;
  file: string;
  severity: number;
  message: string;
  timestamp: string;
}

const SEVERITY_COLORS: Record<number, string> = {
  1: "#000000", // info: black
  2: "#f57c00", // warning: orange
  3: "#c62828", // error: red
};

export default function LogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [search, setSearch] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [file, setFile] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchLogs() {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (deviceId) params.set("deviceId", deviceId);
      if (file) params.set("file", file);

      try {
        const res = await fetch(`${API}/api/console/logs?pageSize=100&${params}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setLogs(data.data);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error("Failed to load logs", err);
        }
      }
    }

    fetchLogs();
    return () => controller.abort();
  }, [search, deviceId, file]);

  return (
    <>
      <section className="list">
        <div className="pane-header">
          <span>Log Viewer</span>
          <span>{logs.length} entries</span>
        </div>
        <div style={{ padding: "8px 12px", borderBottom: "1px solid var(--pane-border)", display: "flex", gap: "8px" }}>
          <input
            type="text"
            placeholder="Search messages..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1, padding: "4px 8px", border: "1px solid var(--pane-border)", borderRadius: "3px" }}
          />
          <input
            type="text"
            placeholder="Device ID (optional)"
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
            style={{ width: "200px", padding: "4px 8px", border: "1px solid var(--pane-border)", borderRadius: "3px" }}
          />
          <input
            type="text"
            placeholder="Log file (optional)"
            value={file}
            onChange={(e) => setFile(e.target.value)}
            style={{ width: "200px", padding: "4px 8px", border: "1px solid var(--pane-border)", borderRadius: "3px" }}
          />
        </div>
        <div className="list-scroll">
          <table className="list-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Device</th>
                <th>Component</th>
                <th>File</th>
                <th>Severity</th>
                <th>Message</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="mono" style={{ fontSize: "11px" }}>
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td>{log.device?.name ?? "—"}</td>
                  <td className="mono" style={{ fontSize: "11px" }}>{log.component}</td>
                  <td className="mono" style={{ fontSize: "11px" }}>{log.file}</td>
                  <td>
                    <span style={{ color: SEVERITY_COLORS[log.severity] ?? "#000", fontWeight: 600 }}>
                      {log.level}
                    </span>
                  </td>
                  <td style={{ color: SEVERITY_COLORS[log.severity] ?? "#000" }}>{log.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="details">
        <h3>About the log viewer</h3>
        <p>
          This is a simplified CMTrace-style viewer. Severity 1 (Info) is black, 2 (Warning) is orange, 3 (Error) is red.
          Filter by device to trace a single client&apos;s install, or by log file to see all events from one component.
        </p>
      </section>
    </>
  );
}