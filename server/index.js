const express = require("express");
const fs = require("fs");
const path = require("path");

const {
  failAllServices,
  failService,
  getInternalServices,
  getMetrics,
  getServiceSnapshots,
  recoverAllServices,
  recoverService,
  recordServiceSuccess,
  resetMetrics,
  simulateServiceRequest,
  updateHeartbeats
} = require("./services");
const {
  getActiveStrategy,
  getActiveStrategyLabel,
  getStrategies,
  selectService,
  setActiveStrategy
} = require("./loadBalancer");
const {
  FALLBACK_RESPONSE,
  RETRY_DELAYS,
  canReceiveTraffic,
  markCircuitFailure,
  markCircuitSuccess,
  refreshCircuitBreakers,
  sleep
} = require("./faultTolerance");

const app = express();
const PORT = process.env.PORT || 5000;
const logs = [];

let logSequence = 0;
let requestSequence = 0;

app.use(express.json());

function addLog(type, message) {
  logs.unshift({
    id: ++logSequence,
    type,
    message,
    time: new Date().toISOString()
  });

  if (logs.length > 150) {
    logs.pop();
  }
}

function runHealthCheck() {
  updateHeartbeats();
  refreshCircuitBreakers(getInternalServices(), addLog);
}

function getSessionId(req) {
  return (
    req.body?.sessionId ||
    req.headers["x-demo-session"] ||
    "dashboard-demo-session"
  );
}

async function handleSingleRequest(sessionId) {
  const requestId = `REQ-${String(++requestSequence).padStart(4, "0")}`;
  const triedServiceIds = new Set();

  for (let attempt = 1; attempt <= RETRY_DELAYS.length + 1; attempt += 1) {
    runHealthCheck();

    const candidates = getInternalServices().filter(
      (service) => canReceiveTraffic(service) && !triedServiceIds.has(service.id)
    );

    if (!candidates.length) {
      break;
    }

    if (attempt > 1) {
      const backoffDelay = RETRY_DELAYS[attempt - 2] || RETRY_DELAYS.at(-1);
      addLog(
        "retry",
        `[${requestId}] Retry attempt ${attempt} after ${backoffDelay}ms exponential backoff.`
      );
      await sleep(backoffDelay);
    }

    const selectedService = selectService(candidates, sessionId);

    if (!selectedService) {
      break;
    }

    addLog(
      "processing",
      `[${requestId}] ${getActiveStrategyLabel()} selected ${selectedService.name}.`
    );

    try {
      const result = await simulateServiceRequest(selectedService);
      recordServiceSuccess(selectedService, result.responseTime);
      markCircuitSuccess(selectedService, addLog);
      addLog(
        "success",
        `[${requestId}] ${selectedService.name} processed the request in ${result.responseTime}ms.`
      );

      return {
        ok: true,
        fallback: false,
        requestId,
        strategy: getActiveStrategy(),
        service: selectedService.name,
        responseTime: result.responseTime,
        attempts: attempt,
        message: `Processed by ${selectedService.name}`
      };
    } catch (error) {
      triedServiceIds.add(selectedService.id);
      markCircuitFailure(selectedService, addLog);
      addLog(
        "failure",
        `[${requestId}] ${selectedService.name} failed: ${error.message}.`
      );
    }
  }

  addLog(
    "fallback",
    `[${requestId}] ${FALLBACK_RESPONSE}`
  );

  return {
    ok: false,
    fallback: true,
    requestId,
    strategy: getActiveStrategy(),
    service: null,
    responseTime: 0,
    attempts: RETRY_DELAYS.length + 1,
    message: FALLBACK_RESPONSE
  };
}

runHealthCheck();
setInterval(runHealthCheck, 2500);

app.get("/api/health", (req, res) => {
  runHealthCheck();
  res.json({
    status: "ok",
    uptime: Math.round(process.uptime()),
    activeStrategy: getActiveStrategy(),
    services: getServiceSnapshots()
  });
});

app.get("/api/servers", (req, res) => {
  res.json({
    activeStrategy: getActiveStrategy(),
    strategies: getStrategies(),
    servers: getServiceSnapshots()
  });
});

app.get("/api/metrics", (req, res) => {
  res.json({
    activeStrategy: getActiveStrategy(),
    metrics: getMetrics()
  });
});

app.get("/api/logs", (req, res) => {
  res.json({ logs });
});

app.post("/api/request", async (req, res) => {
  const result = await handleSingleRequest(getSessionId(req));
  res.json(result);
});

app.post("/api/burst", async (req, res) => {
  const requestedCount = Number(req.body?.count || 10);
  const count = Math.min(Math.max(requestedCount, 1), 50);
  const sessionId = getSessionId(req);
  const results = await Promise.all(
    Array.from({ length: count }, () => handleSingleRequest(sessionId))
  );

  res.json({
    count,
    results,
    fallbackCount: results.filter((result) => result.fallback).length
  });
});

app.post("/api/strategy", (req, res) => {
  const nextStrategy = req.body?.strategy;

  if (!setActiveStrategy(nextStrategy)) {
    return res.status(400).json({ error: "Unknown load balancing strategy" });
  }

  addLog("strategy", `Active load balancing strategy changed to ${getActiveStrategyLabel()}.`);
  return res.json({
    activeStrategy: getActiveStrategy(),
    strategies: getStrategies()
  });
});

app.post("/api/admin/services/:id/fail", (req, res) => {
  const service = failService(req.params.id);

  if (!service) {
    return res.status(404).json({ error: "Service not found" });
  }

  addLog("admin", `${service.name} was manually failed. Health checks now mark it DOWN.`);
  return res.json({ service });
});

app.post("/api/admin/services/:id/recover", (req, res) => {
  const service = recoverService(req.params.id);

  if (!service) {
    return res.status(404).json({ error: "Service not found" });
  }

  addLog("admin", `${service.name} was recovered and can receive traffic again.`);
  return res.json({ service });
});

app.post("/api/admin/fail-all", (req, res) => {
  failAllServices();
  addLog("admin", "All services were manually failed.");
  res.json({ servers: getServiceSnapshots() });
});

app.post("/api/admin/recover-all", (req, res) => {
  recoverAllServices();
  addLog("admin", "All services were recovered.");
  res.json({ servers: getServiceSnapshots() });
});

app.post("/api/logs/clear", (req, res) => {
  logs.length = 0;
  res.json({ logs });
});

app.post("/api/metrics/reset", (req, res) => {
  resetMetrics();
  addLog("admin", "Metrics and circuit breaker counters were reset.");
  res.json({ metrics: getMetrics(), servers: getServiceSnapshots() });
});

const clientDist = path.join(__dirname, "..", "client", "dist");
const indexHtml = path.join(clientDist, "index.html");

if (fs.existsSync(indexHtml)) {
  app.use(express.static(clientDist));

  app.get("*", (req, res) => {
    res.sendFile(indexHtml);
  });
} else {
  app.get("/", (req, res) => {
    res.send("Client build not found. Run npm run build before npm start.");
  });
}

app.listen(PORT, () => {
  console.log(`Distributed Systems Mini Dashboard running on port ${PORT}`);
});
