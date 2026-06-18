# Distributed Systems Mini Dashboard

This project is a simple distributed systems simulation dashboard built with React and Node.js. It is designed as a university demo project, so the code stays small, readable, and easy to present.

The app has one Express gateway and three simulated backend service nodes. The React dashboard lets you switch load balancing strategies, send test requests, fail and recover services, watch heartbeats, and see retry, circuit breaker, and fallback behavior in the logs.

## Concepts Mapping

| Concept | Where it is implemented |
| --- | --- |
| Load Balancing | `server/loadBalancer.js` chooses which service receives each request. |
| Round Robin | `chooseRoundRobin` rotates through healthy services. |
| Weighted Round Robin | `chooseWeightedRoundRobin` repeats services according to their weight. |
| Least Connections | `chooseLeastConnections` sends traffic to the service with the fewest active connections. |
| Least Response Time | `chooseLeastResponseTime` selects the service with the lowest average response time. |
| Random | `chooseRandom` picks one healthy service randomly. |
| Power of Two Choices | `choosePowerOfTwo` compares two random services and picks the better one. |
| Sticky Session | `chooseStickySession` remembers the selected service for the demo session. |
| Health Check | `runHealthCheck` in `server/index.js` runs periodically. |
| Heartbeat | `updateHeartbeats` in `server/services.js` updates the last heartbeat time for UP services. |
| Retry with Backoff | `handleSingleRequest` in `server/index.js` retries failed requests after 300ms, 600ms, and 1200ms. |
| Circuit Breaker | `server/faultTolerance.js` opens, half-opens, and closes circuits. |
| Fallback | `FALLBACK_RESPONSE` is returned when no service can handle traffic. |
| Fault Tolerance | Manual fail/recover controls and retry/circuit/fallback logic work together. |

## Architecture

```mermaid
flowchart LR
  Browser["Browser"] --> React["React Dashboard"]
  React --> Gateway["Express Gateway"]
  Gateway --> LB["Load Balancer"]
  LB --> S1["Service 1"]
  LB --> S2["Service 2"]
  LB --> S3["Service 3"]
  Gateway --> FT["Retry + Circuit Breaker + Fallback"]
```

## Folder Structure

```text
distributed-systems-mini-dashboard/
  package.json
  README.md
  server/
    index.js
    loadBalancer.js
    services.js
    faultTolerance.js
    dev.js
  client/
    package.json
    index.html
    vite.config.js
    src/
      App.jsx
      main.jsx
      api.js
      components/
        ServerCard.jsx
        LogsPanel.jsx
        Controls.jsx
      styles.css
```

## Run Locally

Recommended Node.js versions: Node 18 LTS, Node 20 LTS, or Node 22+. Node 21 may print an engine warning because it is not an LTS line supported by Vite, but the app was still verified locally.

Install dependencies:

```bash
npm install
```

Build the React frontend:

```bash
npm run build
```

Start the Express backend and serve the built frontend:

```bash
npm start
```

Open:

```text
http://localhost:5000
```

## Run in Development

Install root and client dependencies:

```bash
npm run install-all
```

Start backend and frontend development servers:

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

The Vite dev server proxies `/api` requests to the Express backend on port `5000`.

## Render Deployment

No Docker is needed. Deploy this as one Render Web Service.

1. Push this project to a GitHub repository.
2. In Render, create a new Web Service.
3. Connect the GitHub repository.
4. Set the build command:

```bash
npm install && npm run build
```

5. Set the start command:

```bash
npm start
```

6. Deploy and open the Render URL.

The backend serves the React build files from `client/dist`, so the Render URL opens the dashboard directly.

## Demo Scenarios

1. Normal Round Robin distribution: keep all services UP, select Round Robin, send 10 requests, and show the request counts moving across services.
2. Weighted Round Robin distribution: switch to Weighted Round Robin, reset metrics, send 30 requests, and show that higher weight services receive more traffic.
3. Fail one service: click Fail Service 1, send requests, and show that Service 1 is skipped.
4. Fail all services: click Fail All, send a request, and show the fallback response in the logs.
5. Trigger circuit breaker: recover all, send repeated bursts, and watch a service circuit open after 3 consecutive simulated failures. After cooldown it moves to HALF_OPEN, then CLOSED if a test request succeeds.
6. Recover service: manually recover a failed service and show that it receives traffic again.
7. Compare Least Response Time: switch to Least Response Time and show that the lower-delay service is preferred.

## API Endpoints

- `GET /api/health`
- `GET /api/servers`
- `GET /api/metrics`
- `GET /api/logs`
- `POST /api/request`
- `POST /api/burst`
- `POST /api/strategy`
- `POST /api/admin/services/:id/fail`
- `POST /api/admin/services/:id/recover`
- `POST /api/admin/fail-all`
- `POST /api/admin/recover-all`
- `POST /api/logs/clear`
- `POST /api/metrics/reset`

## Presentation Tips

Start with all services healthy and explain that the Express backend is acting as a gateway. Then switch strategies live, send bursts, and use the logs as the main evidence of what happened. For fault tolerance, fail all services to show fallback immediately, then recover them and send repeated bursts to show retry and circuit breaker behavior.
