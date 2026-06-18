const STRATEGIES = [
  { value: "round-robin", label: "Round Robin" },
  { value: "weighted-round-robin", label: "Weighted Round Robin" },
  { value: "least-connections", label: "Least Connections" },
  { value: "least-response-time", label: "Least Response Time" },
  { value: "random", label: "Random" },
  { value: "power-of-two", label: "Power of Two Choices" },
  { value: "sticky-session", label: "Sticky Session" }
];

let activeStrategy = "round-robin";
let roundRobinIndex = 0;
let weightedRoundRobinIndex = 0;
const stickySessions = new Map();

function getStrategies() {
  return STRATEGIES;
}

function getActiveStrategy() {
  return activeStrategy;
}

function getActiveStrategyLabel() {
  return (
    STRATEGIES.find((strategy) => strategy.value === activeStrategy)?.label ||
    activeStrategy
  );
}

function setActiveStrategy(nextStrategy) {
  if (!STRATEGIES.some((strategy) => strategy.value === nextStrategy)) {
    return false;
  }

  activeStrategy = nextStrategy;
  return true;
}

function chooseRoundRobin(candidates) {
  const selected = candidates[roundRobinIndex % candidates.length];
  roundRobinIndex += 1;
  return selected;
}

function chooseWeightedRoundRobin(candidates) {
  const weightedPool = candidates.flatMap((service) =>
    Array.from({ length: Math.max(1, service.weight) }, () => service)
  );
  const selected = weightedPool[weightedRoundRobinIndex % weightedPool.length];
  weightedRoundRobinIndex += 1;
  return selected;
}

function chooseLeastConnections(candidates) {
  return [...candidates].sort(
    (a, b) => a.activeConnections - b.activeConnections
  )[0];
}

function chooseLeastResponseTime(candidates) {
  return [...candidates].sort((a, b) => {
    const aTime = a.averageResponseTime || a.artificialDelay;
    const bTime = b.averageResponseTime || b.artificialDelay;
    return aTime - bTime;
  })[0];
}

function chooseRandom(candidates) {
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function choosePowerOfTwo(candidates) {
  if (candidates.length === 1) {
    return candidates[0];
  }

  const first = chooseRandom(candidates);
  let second = chooseRandom(candidates);

  while (second.id === first.id && candidates.length > 1) {
    second = chooseRandom(candidates);
  }

  if (first.activeConnections !== second.activeConnections) {
    return first.activeConnections < second.activeConnections ? first : second;
  }

  return (first.averageResponseTime || first.artificialDelay) <=
    (second.averageResponseTime || second.artificialDelay)
    ? first
    : second;
}

function chooseStickySession(candidates, sessionId) {
  const existingServiceId = stickySessions.get(sessionId);
  const existingService = candidates.find(
    (service) => service.id === existingServiceId
  );

  if (existingService) {
    return existingService;
  }

  const selected = chooseRoundRobin(candidates);
  stickySessions.set(sessionId, selected.id);
  return selected;
}

function selectService(candidates, sessionId = "demo-session") {
  if (!candidates.length) {
    return null;
  }

  switch (activeStrategy) {
    case "weighted-round-robin":
      return chooseWeightedRoundRobin(candidates);
    case "least-connections":
      return chooseLeastConnections(candidates);
    case "least-response-time":
      return chooseLeastResponseTime(candidates);
    case "random":
      return chooseRandom(candidates);
    case "power-of-two":
      return choosePowerOfTwo(candidates);
    case "sticky-session":
      return chooseStickySession(candidates, sessionId);
    case "round-robin":
    default:
      return chooseRoundRobin(candidates);
  }
}

module.exports = {
  getActiveStrategy,
  getActiveStrategyLabel,
  getStrategies,
  selectService,
  setActiveStrategy
};
