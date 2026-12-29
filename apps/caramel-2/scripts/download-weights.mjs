#!/usr/bin/env bun
/**
 * 从 Hugging Face 下载 caramel-2 权重到 engine/weights/（约 2.4 GB）。
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(__dirname, "..");
const weightsDir = path.join(appRoot, "engine", "weights");
const marker = path.join(weightsDir, "model.safetensors");

if (existsSync(marker)) {
  console.log("[weights] 已存在 model.safetensors，跳过下载。");
  process.exit(0);
}

const py = path.join(appRoot, ".venv", "bin", "python");
if (!existsSync(py)) {
  console.error("[weights] 请先运行 setup-python（bun run dev 会自动执行）。");
  process.exit(1);
}

console.log("[weights] 开始下载 naklecha/caramel-2 → engine/weights/（约 2.4 GB）…");
mkdirSync(weightsDir, { recursive: true });

const script = `
from huggingface_hub import snapshot_download
from pathlib import Path
dest = Path(${JSON.stringify(weightsDir)})
snapshot_download(repo_id="naklecha/caramel-2", local_dir=str(dest))
print("done")
`;

const r = spawnSync(py, ["-c", script], { stdio: "inherit", cwd: appRoot });
process.exit(r.status ?? 1);