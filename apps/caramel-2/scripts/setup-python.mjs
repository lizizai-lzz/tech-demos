#!/usr/bin/env bun
/**
 * 创建 Python venv、安装依赖（Linux 额外装 mlx[cpu]），固定 tokenizers 0.22.2。
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(__dirname, "..");
const engineDir = path.join(appRoot, "engine");
const venvDir = path.join(appRoot, ".venv");
const py = path.join(venvDir, "bin", "python");
const pip = path.join(venvDir, "bin", "pip");
const isLinux = process.platform === "linux";

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: "inherit", ...opts });
  if (r.status !== 0) {
    process.exit(r.status ?? 1);
  }
}

function findPython() {
  for (const c of ["python3.12", "python3.13", "python3.11", "python3"]) {
    const r = spawnSync(c, ["--version"], { encoding: "utf8" });
    if (r.status === 0) {
      const m = r.stdout?.match(/3\.(\d+)/) || r.stderr?.match(/3\.(\d+)/);
      if (m && Number(m[1]) >= 11) return c;
    }
  }
  console.error("需要 Python >= 3.11（建议 3.12）。");
  process.exit(1);
}

const systemPy = findPython();

if (!existsSync(py)) {
  console.log("[setup-python] 创建 .venv …");
  run(systemPy, ["-m", "venv", venvDir]);
}

const uv = spawnSync("uv", ["--version"], { encoding: "utf8" });
const useUv = uv.status === 0;

console.log("[setup-python] 安装 requirements.txt …");
if (useUv) {
  run("uv", ["pip", "install", "--python", py, "-r", path.join(engineDir, "requirements.txt")]);
} else {
  run(pip, ["install", "--upgrade", "pip"]);
  run(pip, ["install", "-r", path.join(engineDir, "requirements.txt")]);
}

if (isLinux) {
  console.log("[setup-python] Linux：安装 mlx[cpu]==0.32.5 …");
  if (useUv) {
    run("uv", ["pip", "install", "--python", py, "mlx[cpu]==0.32.5"]);
  } else {
    run(pip, ["install", "mlx[cpu]==0.32.5"]);
  }
}

console.log("[setup-python] 校验 tokenizers 版本 …");
const tok = spawnSync(py, ["-c", "import tokenizers; print(tokenizers.__version__)"], {
  encoding: "utf8",
});
const ver = tok.stdout?.trim();
if (ver !== "0.22.2") {
  console.error(`tokenizers 必须是 0.22.2，当前为 ${ver ?? "未知"}`);
  process.exit(1);
}

console.log("[setup-python] 完成。");