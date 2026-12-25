const API = process.env.API_URL ?? "http://localhost:4000";

export async function StatusBar() {
  let serverTime = "site server unreachable";
  try {
    const res = await fetch(`${API}/health`, { cache: "no-store" });
    if (res.ok) {
      const body = (await res.json()) as { serverTime: string };
      serverTime = body.serverTime.replace("T", " ").replace("Z", "");
    }
  } catch {
    // API down: status bar reports it instead of crashing the shell
  }

  return (
    <footer className="statusbar">
      <span className="status-dot" />
      <span>Site server: localhost:4000</span>
      <span>Simulation time: {serverTime}</span>
      <span style={{ marginLeft: "auto" }}>novatide.local</span>
    </footer>
  );
}