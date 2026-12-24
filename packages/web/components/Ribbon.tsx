export function Ribbon() {
  return (
    <header className="ribbon">
      <div className="ribbon-brand">Novatide · Configuration Manager</div>
      <nav className="ribbon-tabs">
        <span className="ribbon-tab active">Home</span>
        <span className="ribbon-tab">Assets and Compliance</span>
        <span className="ribbon-tab">Software Library</span>
        <span className="ribbon-tab">Monitoring</span>
        <span className="ribbon-tab">Administration</span>
      </nav>
      <div className="ribbon-actions">
        <button className="btn">Refresh</button>
      </div>
    </header>
  );
}