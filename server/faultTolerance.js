const CIRCUIT_FAILURE_THRESHOLD = 3;
const CIRCUIT_COOLDOWN_MS = 8000;
const RETRY_DELAYS = [300, 600, 1200];
const FALLBACK_RESPONSE =
  "Fallback response: all services are currently unavailable, request queued for later processing.";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function canReceiveTraffic(service) {
  return service.status === "UP" && service.circuitBreakerState !== "OPEN";
}

function refreshCircuitBreakers(services, addLog) {
  const now = Date.now();

  services.forEach((service) => {
    if (
      service.circuitBreakerState === "OPEN" &&
      service.circuitOpenedAt &&
      now - service.circuitOpenedAt >= CIRCUIT_COOLDOWN_MS
    ) {
      service.circuitBreakerState = "HALF_OPEN";
      service.consecutiveFailures = 0;
      addLog(
        "circuit",
        `${service.name} circuit moved from OPEN to HALF_OPEN for a test request.`
      );
    }
  });
}

function markCircuitSuccess(service, addLog) {
  if (service.circuitBreakerState === "HALF_OPEN") {
    service.circuitBreakerState = "CLOSED";
    service.circuitOpenedAt = null;
    addLog(
      "circuit",
      `${service.name} test request succeeded. Circuit moved to CLOSED.`
    );
  }

  service.consecutiveFailures = 0;
}

function markCircuitFailure(service, addLog) {
  service.failureCount += 1;
  service.consecutiveFailures += 1;

  if (service.circuitBreakerState === "HALF_OPEN") {
    openCircuit(service, addLog, "HALF_OPEN test request failed");
    return;
  }

  if (
    service.consecutiveFailures >= CIRCUIT_FAILURE_THRESHOLD &&
    service.circuitBreakerState !== "OPEN"
  ) {
    openCircuit(service, addLog, "3 failures in a row");
  }
}

function openCircuit(service, addLog, reason) {
  service.circuitBreakerState = "OPEN";
  service.circuitOpenedAt = Date.now();
  addLog(
    "circuit",
    `${service.name} circuit opened because of ${reason}. It will skip traffic during cooldown.`
  );
}

module.exports = {
  FALLBACK_RESPONSE,
  RETRY_DELAYS,
  canReceiveTraffic,
  markCircuitFailure,
  markCircuitSuccess,
  refreshCircuitBreakers,
  sleep
};
