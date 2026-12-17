#!/usr/bin/env bun
/**
 * 一键开发：Python 引擎 + Vite 前端（/api、/generations 代理到引擎）。
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(__dirname, "..");
const enginePort = Number(process.env.CARAMEL_ENGINE_PORT || 7860);

spawnSync("bun", [path.join(appRoot, "scripts/setup-python.mjs")], {
  cwd: appRoot,
  stdio: "inherit",
});

spawnSync("bun", [path.join(appRoot, "scripts/download-weights.mjs")], {
  cwd: appRoot,
  stdio: "inherit",
});

const py = path.join(appRoot, ".venv", "bin", "python");
const serverPy = path.join(appRoot, "engine", "server.py");

if (!existsSync(py)) {
  console.error("Python venv 未创建成功。");
  process.exit(1);
}

console.log(`[dev] 启动引擎 127.0.0.1:${enginePort} …`);
const engine = spawn(py, [serverPy, "--port", String(enginePort)], {
  cwd: path.join(appRoot, "engine"),
  stdio: "inherit",
  env: { ...process.env, PYTHONUNBUFFERED: "1" },
});

engine.on("exit", (code) => {
  if (code && code !== 0) process.exit(code);
});

const vite = spawn("bun", ["run", "vite", "--host", "127.0.0.1"], {
  cwd: appRoot,
  stdio: "inherit",
  env: { ...process.env, CARAMEL_ENGINE_PORT: String(enginePort) },
});

function shutdown() {
  engine.kill("SIGTERM");
  vite.kill("SIGTERM");
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

vite.on("exit", (code) => {
  engine.kill("SIGTERM");
  process.exit(code ?? 0);
});