const services = [
  {
    id: "service-1",
    name: "Service 1",
    status: "UP",
    weight: 1,
    requestCount: 0,
    successCount: 0,
    activeConnections: 0,
    totalResponseTime: 0,
    averageResponseTime: 0,
    failureCount: 0,
    consecutiveFailures: 0,
    circuitBreakerState: "CLOSED",
    circuitOpenedAt: null,
    artificialDelay: 220,
    failureRate: 0.12,
    lastHeartbeat: null
  },
  {
    id: "service-2",
    name: "Service 2",
    status: "UP",
    weight: 2,
    requestCount: 0,
    successCount: 0,
    activeConnections: 0,
    totalResponseTime: 0,
    averageResponseTime: 0,
    failureCount: 0,
    consecutiveFailures: 0,
    circuitBreakerState: "CLOSED",
    circuitOpenedAt: null,
    artificialDelay: 380,
    failureRate: 0.22,
    lastHeartbeat: null
  },
  {
    id: "service-3",
    name: "Service 3",
    status: "UP",
    weight: 3,
    requestCount: 0,
    successCount: 0,
    activeConnections: 0,
    totalResponseTime: 0,
    averageResponseTime: 0,
    failureCount: 0,
    consecutiveFailures: 0,
    circuitBreakerState: "CLOSED",
    circuitOpenedAt: null,
    artificialDelay: 620,
    failureRate: 0.08,
    lastHeartbeat: null
  }
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getInternalServices() {
  return services;
}

function getServiceById(id) {
  return services.find((service) => service.id === id);
}

function getServiceSnapshots() {
  return services.map((service) => ({
    id: service.id,
    name: service.name,
    status: service.status,
    weight: service.weight,
    requestCount: service.requestCount,
    successCount: service.successCount,
    activeConnections: service.activeConnections,
    averageResponseTime: service.averageResponseTime,
    failureCount: service.failureCount,
    consecutiveFailures: service.consecutiveFailures,
    circuitBreakerState: service.circuitBreakerState,
    artificialDelay: service.artificialDelay,
    failureRate: service.failureRate,
    lastHeartbeat: service.lastHeartbeat
  }));
}

async function simulateServiceRequest(service) {
  if (!service || service.status !== "UP") {
    throw new Error("service is DOWN");
  }

  const jitter = Math.floor(Math.random() * 180);
  const plannedDelay = service.artificialDelay + jitter;
  const startedAt = Date.now();

  service.requestCount += 1;
  service.activeConnections += 1;

  try {
    await sleep(plannedDelay);

    if (service.status !== "UP") {
      throw new Error("service went DOWN while processing");
    }

    if (Math.random() < service.failureRate) {
      throw new Error("simulated service failure");
    }

    return {
      responseTime: Date.now() - startedAt
    };
  } finally {
    service.activeConnections = Math.max(0, service.activeConnections - 1);
  }
}

function recordServiceSuccess(service, responseTime) {
  service.successCount += 1;
  service.totalResponseTime += responseTime;
  service.averageResponseTime = Math.round(
    service.totalResponseTime / service.successCount
  );
}

function updateHeartbeats() {
  const now = new Date().toISOString();

  services.forEach((service) => {
    if (service.status === "UP") {
      service.lastHeartbeat = now;
    }
  });
}

function failService(id) {
  const service = getServiceById(id);

  if (!service) {
    return null;
  }

  service.status = "DOWN";
  service.activeConnections = 0;
  return service;
}

function recoverService(id) {
  const service = getServiceById(id);

  if (!service) {
    return null;
  }

  service.status = "UP";
  service.consecutiveFailures = 0;
  service.circuitBreakerState = "CLOSED";
  service.circuitOpenedAt = null;
  service.lastHeartbeat = new Date().toISOString();
  return service;
}

function failAllServices() {
  services.forEach((service) => failService(service.id));
}

function recoverAllServices() {
  services.forEach((service) => recoverService(service.id));
}

function resetMetrics() {
  services.forEach((service) => {
    service.requestCount = 0;
    service.successCount = 0;
    service.activeConnections = 0;
    service.totalResponseTime = 0;
    service.averageResponseTime = 0;
    service.failureCount = 0;
    service.consecutiveFailures = 0;
    service.circuitBreakerState = "CLOSED";
    service.circuitOpenedAt = null;
  });
}

function getMetrics() {
  const totalRequests = services.reduce(
    (total, service) => total + service.requestCount,
    0
  );
  const successfulRequests = services.reduce(
    (total, service) => total + service.successCount,
    0
  );
  const failedRequests = services.reduce(
    (total, service) => total + service.failureCount,
    0
  );
  const activeConnections = services.reduce(
    (total, service) => total + service.activeConnections,
    0
  );
  const totalResponseTime = services.reduce(
    (total, service) => total + service.totalResponseTime,
    0
  );

  return {
    totalRequests,
    successfulRequests,
    failedRequests,
    activeConnections,
    averageResponseTime: successfulRequests
      ? Math.round(totalResponseTime / successfulRequests)
      : 0
  };
}

module.exports = {
  failAllServices,
  failService,
  getInternalServices,
  getMetrics,
  getServiceById,
  getServiceSnapshots,
  recoverAllServices,
  recoverService,
  recordServiceSuccess,
  resetMetrics,
  simulateServiceRequest,
  updateHeartbeats
};
