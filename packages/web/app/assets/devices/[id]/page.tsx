"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface Device {
  id: string;
  name: string;
  os: string;
  clientState: string;
  agentOffline: boolean;
  lastHeartbeatAt: string | null;
}

export default function DeviceDetailsPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [device, setDevice] = useState<Device | null>(null);
  const [installingClient, setInstallingClient] = useState(false);
  const [markingOnline, setMarkingOnline] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API}/api/console/devices/${params.id}`)
      .then((r) => r.json())
      .then(setDevice);
  }, [params.id]);

  async function installClient() {
    setInstallingClient(true);
    setActionMsg(null);
    const res = await fetch(`${API}/api/console/devices/install-client`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId: params.id }),
    });
    setInstallingClient(false);
    if (res.ok) {
      setActionMsg("Client installation requested. Check ccmsetup.log for progress.");
      router.refresh();
    } else {
      const body = await res.json();
      setActionMsg(body.error ?? "Install failed");
    }
  }

  async function markOnline() {
    setMarkingOnline(true);
    setActionMsg(null);
    const res = await fetch(`${API}/api/console/devices/mark-online`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId: params.id }),
    });
    setMarkingOnline(false);
    if (res.ok) {
      setActionMsg("Device marked online. Next heartbeat will update status.");
      router.refresh();
    } else {
      const body = await res.json();
      setActionMsg(body.error ?? "Mark online failed");
    }
  }

  if (!device) return <div className="p-4">Loading...</div>;

  const stateColor = (s: string) => {
    if (s === "ACTIVE") return "#2e7d32";
    if (s === "INACTIVE") return "#f57c00";
    return "#757575";
  };

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Device: {device.name}</span></div>
        <div className="list-scroll" style={{ padding: 14 }}>
          <p><strong>Name:</strong> {device.name}</p>
          <p><strong>OS:</strong> {device.os}</p>
          <p>
            <strong>Client State:</strong>{" "}
            <span style={{ color: stateColor(device.clientState), fontWeight: 600 }}>
              {device.clientState}
            </span>
          </p>
          <p><strong>Agent Offline:</strong> {device.agentOffline ? "Yes" : "No"}</p>
          <p><strong>Last Heartbeat:</strong> {device.lastHeartbeatAt ? new Date(device.lastHeartbeatAt).toLocaleString() : "Never"}</p>
          
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button 
              className="btn" 
              disabled={installingClient || markingOnline} 
              onClick={installClient}
            >
              {installingClient ? "Installing…" : "Install Client"}
            </button>
            <button 
              className="btn" 
              disabled={installingClient || markingOnline} 
              onClick={markOnline}
            >
              {markingOnline ? "Marking…" : "Mark Online"}
            </button>
          </div>
          {actionMsg && <p className="mono" style={{ marginTop: 8 }}>{actionMsg}</p>}
        </div>
      </section>
      <section className="details">
        <h3>About this device</h3>
        <p>Use the actions above to install the client or mark the device online for troubleshooting scenarios.</p>
      </section>
    </>
  );
}