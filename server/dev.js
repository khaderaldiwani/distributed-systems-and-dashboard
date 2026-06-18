const { spawn } = require("child_process");

const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";

const processes = [
  {
    name: "backend",
    command: "node",
    args: ["server/index.js"],
    env: { ...process.env, PORT: process.env.PORT || "5000" }
  },
  {
    name: "frontend",
    command: npmCommand,
    args: ["run", "dev", "--prefix", "client"],
    env: process.env
  }
];

const children = processes.map(({ name, command, args, env }) => {
  const child = spawn(command, args, {
    env,
    stdio: ["inherit", "pipe", "pipe"],
    shell: false
  });

  child.stdout.on("data", (chunk) => {
    process.stdout.write(`[${name}] ${chunk}`);
  });

  child.stderr.on("data", (chunk) => {
    process.stderr.write(`[${name}] ${chunk}`);
  });

  child.on("exit", (code) => {
    if (code !== 0) {
      process.exitCode = code;
    }
  });

  return child;
});

function shutdown() {
  children.forEach((child) => {
    if (!child.killed) {
      child.kill();
    }
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
