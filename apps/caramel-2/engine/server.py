"""Caramel-2 API server for the tech-demos web UI (127.0.0.1 only)."""

from __future__ import annotations

import argparse
import json
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

import mlx.core as mx
import soundfile as sf

from caramel import OUT_DIR, STYLES, VOICES, CaramelEngine

MAX_REQUEST_BYTES = 1_000_000
DEFAULT_STEPS = 10
DEFAULT_BEST_OF = 1


def _device_name() -> str:
    try:
        dev = mx.default_device()
        return str(dev).upper() if dev is not None else "UNKNOWN"
    except Exception:
        return "UNKNOWN"


def _list_generations():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    items = []
    for p in sorted(OUT_DIR.glob("*.wav"), key=lambda x: x.stat().st_mtime, reverse=True):
        try:
            info = sf.info(str(p))
            items.append({"name": p.name, "duration": info.duration})
        except Exception:
            continue
    return items


def _local_origin_ok(handler: BaseHTTPRequestHandler) -> bool:
    host = handler.headers.get("Host", "")
    hostname = host.split(":")[0] if host else ""
    if hostname not in ("127.0.0.1", "localhost"):
        return False
    origin = handler.headers.get("Origin")
    if origin is None:
        return True
    parsed = urlparse(origin)
    return parsed.hostname in ("127.0.0.1", "localhost")


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def _send(self, code: int, mime: str, body: bytes):
        self.send_response(code)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/health":
            body = json.dumps(
                {
                    "status": "ready",
                    "device": _device_name(),
                    "voices": list(VOICES),
                    "styles": list(STYLES.keys()),
                }
            ).encode("utf-8")
            self._send(200, "application/json", body)
        elif self.path == "/api/list":
            self._send(200, "application/json", json.dumps({"items": _list_generations()}).encode("utf-8"))
        elif self.path.startswith("/generations/"):
            name = Path(unquote(self.path[len("/generations/") :])).name
            f = OUT_DIR / name
            if f.is_file() and f.suffix == ".wav":
                self._send(200, "audio/wav", f.read_bytes())
            else:
                self.send_error(404)
        else:
            self.send_error(404)

    def do_POST(self):
        if not _local_origin_ok(self):
            self._send(
                403,
                "application/json",
                json.dumps({"error": "仅允许本机页面调用。"}).encode("utf-8"),
            )
            return
        if self.path != "/api/generate":
            self._send(404, "application/json", b'{"error":"Not found"}')
            return
        try:
            n = int(self.headers.get("Content-Length", 0))
            if not 0 < n <= MAX_REQUEST_BYTES:
                raise ValueError("台词为空或过长。")
            req = json.loads(self.rfile.read(n))
            text = str(req.get("text", "")).strip()
            if not text:
                raise ValueError("台词不能为空。")
            voice = req.get("voice", VOICES[0])
            style = req.get("style", "normal")
            schedule = req.get("schedule", "cosine125_180")
            steps = int(req.get("steps", DEFAULT_STEPS))
            seed = int(req.get("seed", 697))
            best_of = max(1, min(4, int(req.get("best_of", DEFAULT_BEST_OF))))
            path, duration, elapsed = self.server.model.submit(
                self.server.engine.generate,
                text,
                voice=voice,
                seed=seed,
                steps=steps,
                style=style,
                schedule=schedule,
                best_of=best_of,
            ).result()
            body = json.dumps(
                {
                    "name": path.name,
                    "duration": duration,
                    "elapsed": elapsed,
                    "text": text,
                    "voice": voice,
                    "style": style,
                    "seed": seed,
                    "steps": steps,
                    "best_of": best_of,
                }
            ).encode("utf-8")
            self._send(200, "application/json", body)
        except Exception as exc:
            print(f"Error: {exc}", file=sys.stderr, flush=True)
            self._send(400, "application/json", json.dumps({"error": str(exc)}).encode("utf-8"))


def main():
    parser = argparse.ArgumentParser(description="Caramel-2 local API for tech-demos UI.")
    parser.add_argument("--port", type=int, default=7860)
    args = parser.parse_args()
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    except OSError as exc:
        parser.error(f"无法使用端口 {args.port}（{exc.strerror}）。")

    print("正在加载 Caramel-2…", flush=True)
    t0 = time.perf_counter()
    model = ThreadPoolExecutor(max_workers=1)
    engine = model.submit(CaramelEngine).result()
    print(
        f"就绪，设备={_device_name()}，耗时 {time.perf_counter() - t0:.2f}s。"
        f" 监听 http://127.0.0.1:{args.port}",
        flush=True,
    )

    server.engine = engine
    server.model = model
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()