import { useCallback, useEffect, useMemo, useState } from "react";
import {
  changeStrategy,
  clearLogs,
  failAll,
  failService,
  getLogs,
  getMetrics,
  getServers,
  recoverAll,
  recoverService,
  resetMetrics,
  sendBurst,
  sendSingleRequest
} from "./api";
import Controls from "./components/Controls";
import LogsPanel from "./components/LogsPanel";
import ServerCard from "./components/ServerCard";

export default function App() {
  const [servers, setServers] = useState([]);
  const [strategies, setStrategies] = useState([]);
  const [activeStrategy, setActiveStrategy] = useState("round-robin");
  const [metrics, setMetrics] = useState({
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    activeConnections: 0,
    averageResponseTime: 0
  });
  const [logs, setLogs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    const [serversResponse, metricsResponse, logsResponse] = await Promise.all([
      getServers(),
      getMetrics(),
      getLogs()
    ]);

    setServers(serversResponse.servers);
    setStrategies(serversResponse.strategies);
    setActiveStrategy(serversResponse.activeStrategy);
    setMetrics(metricsResponse.metrics);
    setLogs(logsResponse.logs);
  }, []);

  useEffect(() => {
    loadDashboard().catch((loadError) => setError(loadError.message));
    const intervalId = window.setInterval(() => {
      loadDashboard().catch((loadError) => setError(loadError.message));
    }, 1500);

    return () => window.clearInterval(intervalId);
  }, [loadDashboard]);

  async function runAction(action) {
    setBusy(true);
    setError("");

    try {
      await action();
      await loadDashboard();
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy(false);
    }
  }

  const activeStrategyLabel = useMemo(() => {
    return (
      strategies.find((strategy) => strategy.value === activeStrategy)?.label ||
      activeStrategy
    );
  }, [activeStrategy, strategies]);

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <h1>Distributed Systems Mini Dashboard</h1>
          <p>
            Load Balancing, Health Checks, Retry, Circuit Breaker, and Fallback Demo
          </p>
        </div>
        <div className="header-metrics">
          <div>
            <span>Total Requests</span>
            <strong>{metrics.totalRequests}</strong>
          </div>
          <div>
            <span>Failures</span>
            <strong>{metrics.failedRequests}</strong>
          </div>
          <div>
            <span>Avg Response</span>
            <strong>{metrics.averageResponseTime}ms</strong>
          </div>
        </div>
      </header>

      <section className="strategy-panel">
        <div>
          <span className="section-label">Active Strategy</span>
          <strong>{activeStrategyLabel}</strong>
        </div>
        <label>
          Select strategy
          <select
            value={activeStrategy}
            disabled={busy}
            onChange={(event) =>
              runAction(() => changeStrategy(event.target.value))
            }
          >
            {strategies.map((strategy) => (
              <option key={strategy.value} value={strategy.value}>
                {strategy.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      {error ? <div className="error-banner">{error}</div> : null}

      <section className="server-grid">
        {servers.map((server) => (
          <ServerCard key={server.id} server={server} />
        ))}
      </section>

      <div className="dashboard-grid">
        <Controls
          servers={servers}
          busy={busy}
          onSendOne={() => runAction(sendSingleRequest)}
          onSendBurst={(count) => runAction(() => sendBurst(count))}
          onFailService={(id) => runAction(() => failService(id))}
          onRecoverService={(id) => runAction(() => recoverService(id))}
          onFailAll={() => runAction(failAll)}
          onRecoverAll={() => runAction(recoverAll)}
          onClearLogs={() => runAction(clearLogs)}
          onResetMetrics={() => runAction(resetMetrics)}
        />
        <LogsPanel logs={logs} />
      </div>
    </main>
  );
}
