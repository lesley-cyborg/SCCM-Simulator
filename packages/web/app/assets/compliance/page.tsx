import Link from "next/link";

export default function ComplianceIndexPage() {
  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Compliance Settings</span></div>
        <div className="list-scroll" style={{ padding: 16 }}>
          <ul style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <li><Link href="/assets/compliance/config-items" style={{ fontWeight: 600 }}>Configuration Items</Link>
              <p style={{ fontSize: 12, color: "var(--text-dim)" }}>Define rules that check device settings (firewall, BitLocker, local admins).</p>
            </li>
            <li><Link href="/assets/compliance/baselines" style={{ fontWeight: 600 }}>Baselines</Link>
              <p style={{ fontSize: 12, color: "var(--text-dim)" }}>Group config items and deploy them to collections for compliance evaluation.</p>
            </li>
          </ul>
        </div>
      </section>
      <section className="details">
        <h3>About compliance settings</h3>
        <p>Configuration Items define what "correct" looks like. Baselines group them and deploy to collections. The agent scans, reports compliance, and optionally remediates.</p>
      </section>
    </>
  );
}