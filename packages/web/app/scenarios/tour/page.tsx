import Link from "next/link";

export default function GuidedTourPage() {
  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Guided Tour: Your First Scenario</span></div>
        <div className="list-scroll" style={{ padding: 16, maxWidth: 720 }}>
          <h3>Welcome to the SCCM Simulator</h3>
          <p>This tour walks you through your first troubleshooting scenario step-by-step.</p>

          <h4 style={{ marginTop: 16 }}>Step 1: Start a Scenario</h4>
          <p>Go to <Link href="/scenarios"><strong>Scenarios</strong></Link> and click <strong>Start</strong> on "App deployment stuck — content missing". You'll receive a ticket describing the symptom.</p>

          <h4 style={{ marginTop: 16 }}>Step 2: Read the Ticket</h4>
          <p>The ticket says a new application was deployed but devices can't install it. Your job is to find out why.</p>

          <h4 style={{ marginTop: 16 }}>Step 3: Check the Logs</h4>
          <p>Go to <Link href="/monitoring/logs"><strong>Monitoring → Logs</strong></Link>. Filter by <code className="mono">LocationServices.log</code> or <code className="mono">distmgr.log</code>. You'll see "Content not found on any DP".</p>

          <h4 style={{ marginTop: 16 }}>Step 4: Diagnose</h4>
          <p>The content hasn't been distributed to any distribution point. Go to <Link href="/software/applications"><strong>Software Library → Applications</strong></Link>, find the scenario app, and look at its content.</p>

          <h4 style={{ marginTop: 16 }}>Step 5: Fix It</h4>
          <p>On the content details page, click <strong>Distribute Content</strong>. Wait a few seconds for distribution to complete (check <code className="mono">distmgr.log</code>).</p>

          <h4 style={{ marginTop: 16 }}>Step 6: Verify</h4>
          <p>Go back to your scenario run and click <strong>Verify fix</strong>. If the content is distributed, you'll see "✓ Resolved!" and your final score.</p>

          <h4 style={{ marginTop: 16 }}>What You Learned</h4>
          <ul style={{ paddingLeft: 20 }}>
            <li>How to read Configuration Manager log files</li>
            <li>That content must be distributed before clients can install</li>
            <li>How to use the console to diagnose and fix a real issue</li>
          </ul>

          <p style={{ marginTop: 16 }}>
            <Link href="/scenarios" className="btn btn-primary">Start Your First Scenario</Link>
          </p>
        </div>
      </section>
      <section className="details">
        <h3>More scenarios</h3>
        <p>Once you've completed this tour, try the other scenarios: collection limiting, maintenance windows, firewall compliance, task sequence failures, and offline agents.</p>
      </section>
    </>
  );
}