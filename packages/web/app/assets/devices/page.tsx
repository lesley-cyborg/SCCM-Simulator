import Link from "next/link";
import type { Device } from "@sccm/shared";
import { ClientPushButton } from "@/components/ClientPushButton";

const API = process.env.API_URL ?? "http://localhost:4000";

export default async function DevicesPage({ searchParams }: { searchParams: { id?: string } }) {
  const res = await fetch(`${API}/api/console/devices?pageSize=100`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch devices");
  const { data: devices, total } = (await res.json()) as { data: Device[]; total: number };

  const selected = devices.find((d) => String(d.id) === searchParams.id) ?? devices[0];

  return (
    <>
      <section className="list">
        <div className="pane-header">
          <span>Devices</span>
          <span>{total} items</span>
        </div>
        <div className="list-scroll">
          <table className="list-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Operating system</th>
                <th>IP address</th>
              </tr>
            </thead>
            <tbody>
              {devices.map((device) => (
                <tr key={device.id} className={selected && device.id === selected.id ? "selected" : ""}>
                  <td>
                    <Link href={`/assets/devices?id=${device.id}`}>{device.name}</Link>
                  </td>
                  <td>{device.os}</td>
                  <td className="mono">{device.ipAddress ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="details">
        <h3>Device properties</h3>
        {selected ? (
          <>
            <dl className="prop-grid">
              <div className="prop"><dt>Name</dt><dd>{selected.name}</dd></div>
              <div className="prop"><dt>Operating system</dt><dd>{selected.os}</dd></div>
              <div className="prop"><dt>IP address</dt><dd>{selected.ipAddress ?? "—"}</dd></div>
              <div className="prop"><dt>Client state</dt><dd>{selected.clientState}</dd></div>
              <div className="prop"><dt>Resource ID</dt><dd className="mono">{selected.resourceId ?? "Undiscovered"}</dd></div>
            </dl>
            
            <ClientPushButton 
              deviceId={String(selected.id)} 
              clientState={selected.clientState} 
              resourceId={selected.resourceId ?? null} 
            />
          </>
        ) : (
          <p>No devices found.</p>
        )}
      </section>
    </>
  );
}