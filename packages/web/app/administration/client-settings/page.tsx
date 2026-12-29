import { apiGet } from "@/lib/api";

interface ClientSettingsRow {
  id: number;
  name: string;
  policyPollIntervalMins: number;
  hardwareInventoryIntervalDays: number;
  isDefault: boolean;
  _count: { devices: number };
}

export default async function ClientSettingsPage() {
  const { data } = await apiGet<{ data: ClientSettingsRow[] }>("/api/console/client-settings");

  return (
    <>
      <section className="list">
        <div className="pane-header">
          <span>Client Settings</span>
          <span>{data.length} items</span>
        </div>
        <div className="list-scroll">
          <table className="list-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Policy poll (mins)</th>
                <th>HW inventory (days)</th>
                <th>Default</th>
                <th>Assigned devices</th>
              </tr>
            </thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.policyPollIntervalMins}</td>
                  <td>{p.hardwareInventoryIntervalDays}</td>
                  <td>{p.isDefault ? "Yes" : "No"}</td>
                  <td>{p._count.devices}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="details">
        <h3>About client settings</h3>
        <p>
          These intervals drive agent behaviour on the simulation clock: the policy poll interval is
          what the management point returns to each heartbeat, and the inventory interval will drive
          hardware inventory cycles from P3 onwards.
        </p>
      </section>
    </>
  );
}