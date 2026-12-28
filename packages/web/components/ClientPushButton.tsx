"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface Props {
  deviceId: string;
  clientState: string;
  resourceId: number | null;
}

export function ClientPushButton({ deviceId, clientState, resourceId }: Props) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const router = useRouter();

  const isInstalled = clientState === "ACTIVE" || clientState === "INACTIVE";
  const isUndiscovered = resourceId === null;

  async function handlePush() {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`${API}/api/console/devices/${deviceId}/client-push`, {
        method: "POST",
      });
      const data = await res.json();
      
      if (data.result === "SUCCESS") {
        setMessage({ text: data.message, type: "success" });
        router.refresh(); // Re-fetches the server component to show ACTIVE state
      } else {
        setMessage({ text: data.message, type: "error" });
      }
    } catch (err) {
      setMessage({ text: "Network error reaching site server", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px solid var(--pane-border)" }}>
      <button
        onClick={handlePush}
        disabled={loading || isInstalled || isUndiscovered}
        className="btn btn-primary"
      >
        {loading ? "Pushing Client..." : isInstalled ? "Client Installed" : isUndiscovered ? "Undiscovered Device" : "Install Client"}
      </button>
      {message && (
        <p style={{ 
          marginTop: "8px", 
          fontSize: "12px", 
          color: message.type === "success" ? "#2e7d32" : "#c62828",
          fontWeight: 500
        }}>
          {message.text}
        </p>
      )}
    </div>
  );
}