async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || "Request failed");
  }

  return response.json();
}

export function getServers() {
  return request("/api/servers");
}

export function getMetrics() {
  return request("/api/metrics");
}

export function getLogs() {
  return request("/api/logs");
}

export function sendSingleRequest() {
  return request("/api/request", {
    method: "POST",
    body: JSON.stringify({ sessionId: "dashboard-demo-session" })
  });
}

export function sendBurst(count) {
  return request("/api/burst", {
    method: "POST",
    body: JSON.stringify({ count, sessionId: "dashboard-demo-session" })
  });
}

export function changeStrategy(strategy) {
  return request("/api/strategy", {
    method: "POST",
    body: JSON.stringify({ strategy })
  });
}

export function failService(id) {
  return request(`/api/admin/services/${id}/fail`, { method: "POST" });
}

export function recoverService(id) {
  return request(`/api/admin/services/${id}/recover`, { method: "POST" });
}

export function failAll() {
  return request("/api/admin/fail-all", { method: "POST" });
}

export function recoverAll() {
  return request("/api/admin/recover-all", { method: "POST" });
}

export function clearLogs() {
  return request("/api/logs/clear", { method: "POST" });
}

export function resetMetrics() {
  return request("/api/metrics/reset", { method: "POST" });
}
