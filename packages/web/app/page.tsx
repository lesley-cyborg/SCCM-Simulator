export default function Home() {
  return (
    <main style={{ padding: "2rem" }}>
      <h1>SCCM Simulator Console</h1>
      <p>Welcome to the Configuration Manager simulator.</p>
      <nav style={{ marginTop: "2rem" }}>
        <ul>
          <li><a href="/assets">Assets and Compliance</a></li>
          <li><a href="/collections">Collections</a></li>
          <li><a href="/applications">Applications</a></li>
          <li><a href="/deployments">Deployments</a></li>
          <li><a href="/logs">Log Viewer</a></li>
        </ul>
      </nav>
    </main>
  );
}
