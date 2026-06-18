function formatTime(value) {
  return new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(new Date(value));
}

export default function LogsPanel({ logs }) {
  return (
    <section className="panel logs-panel">
      <div className="panel-heading">
        <h2>Logs</h2>
        <span>{logs.length} entries</span>
      </div>

      <div className="logs-list">
        {logs.length === 0 ? (
          <p className="empty-state">No logs yet. Send a request to start the demo.</p>
        ) : (
          logs.map((log) => (
            <div className={`log-entry log-${log.type}`} key={log.id}>
              <span className="log-time">{formatTime(log.time)}</span>
              <p>{log.message}</p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
