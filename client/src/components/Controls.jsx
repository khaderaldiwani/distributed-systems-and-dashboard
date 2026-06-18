export default function Controls({
  servers,
  busy,
  onSendOne,
  onSendBurst,
  onFailService,
  onRecoverService,
  onFailAll,
  onRecoverAll,
  onClearLogs,
  onResetMetrics
}) {
  return (
    <section className="panel controls-panel">
      <div className="panel-heading">
        <h2>Controls</h2>
      </div>

      <div className="control-group">
        <h3>Requests</h3>
        <div className="button-row">
          <button disabled={busy} onClick={onSendOne}>Send 1 Request</button>
          <button disabled={busy} onClick={() => onSendBurst(10)}>Send 10 Requests</button>
          <button disabled={busy} onClick={() => onSendBurst(30)}>Send 30 Requests</button>
        </div>
      </div>

      <div className="control-group">
        <h3>Service Failure Simulation</h3>
        <div className="service-control-list">
          {servers.map((server) => (
            <div className="service-control" key={server.id}>
              <span>{server.name}</span>
              <div className="button-row compact">
                <button
                  className="danger"
                  disabled={busy || server.status === "DOWN"}
                  onClick={() => onFailService(server.id)}
                >
                  Fail
                </button>
                <button
                  className="success"
                  disabled={busy || server.status === "UP"}
                  onClick={() => onRecoverService(server.id)}
                >
                  Recover
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="button-row">
          <button className="danger" disabled={busy} onClick={onFailAll}>Fail All</button>
          <button className="success" disabled={busy} onClick={onRecoverAll}>Recover All</button>
        </div>
      </div>

      <div className="control-group">
        <h3>Maintenance</h3>
        <div className="button-row">
          <button disabled={busy} onClick={onClearLogs}>Clear Logs</button>
          <button disabled={busy} onClick={onResetMetrics}>Reset Metrics</button>
        </div>
      </div>
    </section>
  );
}
