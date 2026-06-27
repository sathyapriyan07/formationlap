#!/usr/bin/env node

import { spawn } from "child_process";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

function run(label, command, args, opts = {}) {
  const child = spawn(command, args, {
    cwd: root,
    stdio: "pipe",
    shell: true,
    ...opts,
  });

  child.stdout.on("data", (data) => {
    for (const line of data.toString().split("\n").filter(Boolean)) {
      console.log(`[${label}] ${line}`);
    }
  });

  child.stderr.on("data", (data) => {
    for (const line of data.toString().split("\n").filter(Boolean)) {
      console.error(`[${label}] ${line}`);
    }
  });

  child.on("close", (code) => {
    console.log(`[${label}] exited with code ${code}`);
  });

  return child;
}

console.log("Starting FOneGrid development servers...");
console.log("");

const server = run("Server", "npx", ["tsx", "server/index.ts"]);
const vite = run("Vite", "npx", ["vite", "--port=3000", "--host=0.0.0.0"]);

process.on("SIGINT", () => {
  server.kill();
  vite.kill();
  process.exit(0);
});

process.on("SIGTERM", () => {
  server.kill();
  vite.kill();
  process.exit(0);
});
