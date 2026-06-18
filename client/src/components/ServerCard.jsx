function formatHeartbeat(value) {
  if (!value) {
    return "No heartbeat yet";
  }

  return new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(new Date(value));
}

function formatFailureRate(value) {
  return `${Math.round(value * 100)}%`;
}

export default function ServerCard({ server }) {
  const statusClass = server.status === "UP" ? "status-up" : "status-down";
  const circuitClass = `circuit-${server.circuitBreakerState.toLowerCase().replace("_", "-")}`;

  return (
    <article className="server-card">
      <div className="server-card__header">
        <div>
          <h2>{server.name}</h2>
          <span className={`pill ${statusClass}`}>{server.status}</span>
        </div>
        <span className={`pill ${circuitClass}`}>{server.circuitBreakerState}</span>
      </div>

      <div className="metrics-grid">
        <div>
          <span>Requests</span>
          <strong>{server.requestCount}</strong>
        </div>
        <div>
          <span>Active</span>
          <strong>{server.activeConnections}</strong>
        </div>
        <div>
          <span>Avg response</span>
          <strong>{server.averageResponseTime}ms</strong>
        </div>
        <div>
          <span>Failures</span>
          <strong>{server.failureCount}</strong>
        </div>
        <div>
          <span>Heartbeat</span>
          <strong>{formatHeartbeat(server.lastHeartbeat)}</strong>
        </div>
        <div>
          <span>Weight</span>
          <strong>{server.weight}</strong>
        </div>
        <div>
          <span>Delay</span>
          <strong>{server.artificialDelay}ms</strong>
        </div>
        <div>
          <span>Failure rate</span>
          <strong>{formatFailureRate(server.failureRate)}</strong>
        </div>
      </div>
    </article>
  );
}
