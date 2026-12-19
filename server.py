"""FightSense: a local web UI for the X3D-S violence detector.

Run from the notebook's Python environment (the one with torch, pytorchvideo and opencv):

    python server.py              # then open http://localhost:8000
    python server.py --port 8080
    python server.py --mock       # UI preview without torch (fake scores, clearly labelled)

The model code below mirrors violence_detection_x3d_4gb.ipynb: same frame preprocessing,
13-frame sampling, 160 px input, normalisation, 5-second segments and the threshold that
the notebook chose on the validation split (results/thresholds.json).
Only the Python standard library is used for the web server, so nothing new needs installing.
"""

import argparse
import hashlib
import json
import math
import os
import sys
import tempfile
import threading
import time
import traceback
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
# The notebook writes checkpoints and results to ~/CV_runs/violence_x3d_s (OUTPUT_ROOT).
# Set FIGHTSENSE_WORK to use another folder that holds checkpoints/ and results/.
def _find_work():
    if os.environ.get("FIGHTSENSE_WORK"):
        return Path(os.environ["FIGHTSENSE_WORK"])
    for cand in (Path.home() / "CV_runs" / "violence_x3d_s", HERE.parent / "violence_x3d_s",
                 HERE.parent / "work"):
        if (cand / "checkpoints").is_dir():
            return cand
    return Path.home() / "CV_runs" / "violence_x3d_s"
WORK = _find_work().expanduser().resolve()
NUM_FRAMES, MODEL_SIZE, IMG = 13, 160, 224
MAX_UPLOAD = 1024 * 1024 * 1024  # 1 GiB
VIDEO_EXT = {".mp4", ".avi", ".mov", ".mkv", ".webm", ".mpeg", ".mpg", ".flv", ".wmv", ".m4v"}

STATE = {"ready": False, "loading": True, "error": None, "device": None, "threshold": None,
         "checkpoint": None, "mock": False}
MODEL = {}
LOCK = threading.Lock()


# --------------------------------------------------------------------------------------
# Model (same as the notebook)
# --------------------------------------------------------------------------------------
def load_model():
    import torch
    import torch.nn as nn
    from pytorchvideo.models.hub.x3d import x3d_s

    ckpts = sorted((WORK / "checkpoints").glob("x3d_s_*.pt"), key=lambda p: p.stat().st_mtime)
    if not ckpts:
        raise FileNotFoundError(f"No x3d_s_*.pt checkpoint in {WORK / 'checkpoints'}. Train the notebook first "
                                "or set FIGHTSENSE_WORK to the folder that holds checkpoints/ and results/.")
    ckpt = ckpts[-1]
    thr_file = WORK / "results" / "thresholds.json"
    threshold = json.loads(thr_file.read_text(encoding="utf-8"))["x3d_s"] if thr_file.is_file() else 0.5

    model = x3d_s(pretrained=False)
    head = model.blocks[-1]
    head.pool.pool.kernel_size = tuple(int(v) for v in head.pool.pool.kernel_size)
    head.proj = nn.Linear(head.proj.in_features, 2)
    head.activation = nn.Identity()
    state = torch.load(ckpt, map_location="cpu", weights_only=True)
    model.load_state_dict(state["best_model"] or state["model"])

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model.to(device).eval()
    MODEL.update(model=model, device=device, torch=torch)
    STATE.update(ready=True, loading=False, device=str(device), threshold=float(threshold),
                 checkpoint=ckpt.name, best_epoch=(state.get("best") or {}).get("epoch"))
    print(f"[FightSense] Model ready on {device} | checkpoint {ckpt.name} | threshold {threshold}")


def preprocess_frame(bgr, size=IMG):
    """Resize short side to `size`, centre-crop a square, BGR -> RGB (uint8)."""
    import cv2
    h, w = bgr.shape[:2]
    s = size / min(h, w)
    nh, nw = max(size, int(round(h * s))), max(size, int(round(w * s)))
    img = cv2.resize(bgr, (nw, nh), interpolation=cv2.INTER_AREA)
    top, left = (nh - size) // 2, (nw - size) // 2
    return cv2.cvtColor(img[top:top + size, left:left + size], cv2.COLOR_BGR2RGB)


def gpu_prepare(xb):
    # (B, T, H, W, 3) uint8 -> (B, 3, T, 160, 160) float, evaluation path of the notebook.
    F = MODEL["torch"].nn.functional
    frames = xb.permute(0, 1, 4, 2, 3).float().div_(255)
    b, t, c, h, w = frames.shape
    frames = F.interpolate(frames.reshape(b * t, c, h, w), size=(MODEL_SIZE, MODEL_SIZE),
                           mode="bilinear", align_corners=False, antialias=True)
    frames = frames.reshape(b, t, c, MODEL_SIZE, MODEL_SIZE)
    return frames.sub_(0.45).div_(0.225).transpose(1, 2).contiguous()


def video_segments(path, seg_seconds=5):
    import cv2
    cap = cv2.VideoCapture(str(path))
    try:
        fps = float(cap.get(cv2.CAP_PROP_FPS))
        if not math.isfinite(fps) or fps <= 0:
            fps = 30.0
        seg_len = max(1, round(fps * seg_seconds))
        buf, start = [], 0
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            buf.append(preprocess_frame(frame))
            if len(buf) == seg_len:
                yield start / fps, (start + len(buf)) / fps, buf
                start += len(buf)
                buf = []
        if buf:
            yield start / fps, (start + len(buf)) / fps, buf
    finally:
        cap.release()


def predict_video(path):
    import numpy as np
    torch, model, device = MODEL["torch"], MODEL["model"], MODEL["device"]
    threshold = STATE["threshold"]
    segments = []
    with torch.inference_mode():
        for start, end, frames in video_segments(path):
            idx = np.linspace(0, len(frames) - 1, NUM_FRAMES).round().astype(int)
            xb = torch.from_numpy(np.stack([frames[j] for j in idx])).unsqueeze(0).to(device)
            with torch.autocast(device_type=device.type, dtype=torch.float16, enabled=device.type == "cuda"):
                logits = model(gpu_prepare(xb))
            p = torch.softmax(logits.float(), -1)[0, 1].item()
            segments.append((start, end, p))
    if not segments:
        raise ValueError("Could not decode any frames from this video. Try an .mp4 (H.264) file.")
    peak = max(p for _, _, p in segments)
    return {"violent": peak >= threshold, "max_probability": peak, "threshold": threshold,
            "segments": [{"start_s": round(a, 2), "end_s": round(b, 2), "probability": round(p, 4)}
                         for a, b, p in segments]}


def mock_predict(data, name):
    """UI preview only: deterministic fake scores derived from the file bytes."""
    seed = int(hashlib.sha256(data[:1 << 20] + name.encode()).hexdigest(), 16)
    n = 2 + seed % 5
    violent = "fight" in name.lower() or "viol" in name.lower()
    segs = []
    for i in range(n):
        r = ((seed >> (12 + 7 * i)) % 100) / 100
        p = 0.35 + 0.6 * r if violent and i == n // 2 else 0.02 + 0.25 * r
        segs.append({"start_s": i * 5.0, "end_s": (i + 1) * 5.0, "probability": round(p, 4)})
    peak = max(s["probability"] for s in segs)
    time.sleep(1.5)
    return {"violent": peak >= 0.3, "max_probability": peak, "threshold": 0.3, "segments": segs, "mock": True}


# --------------------------------------------------------------------------------------
# HTTP
# --------------------------------------------------------------------------------------
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(HERE), **kw)

    def log_message(self, fmt, *args):
        sys.stderr.write("[FightSense] " + fmt % args + "\n")

    def _json(self, obj, status=HTTPStatus.OK):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(HTTPStatus.NO_CONTENT)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Filename")
        self.end_headers()

    def do_GET(self):
        if self.path.startswith("/api/health"):
            return self._json(STATE)
        if self.path in ("/", ""):
            self.path = "/index.html"
        if self.path.split("?")[0] not in ("/index.html", "/favicon.ico"):
            return self._json({"error": "not found"}, HTTPStatus.NOT_FOUND)
        return super().do_GET()

    def do_POST(self):
        if not self.path.startswith("/api/predict"):
            return self._json({"error": "not found"}, HTTPStatus.NOT_FOUND)
        if not STATE["ready"]:
            msg = STATE["error"] or "The model is still loading. Try again in a few seconds."
            return self._json({"error": msg}, HTTPStatus.SERVICE_UNAVAILABLE)
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > MAX_UPLOAD:
            return self._json({"error": "Send a video between 1 byte and 1 GiB."}, HTTPStatus.BAD_REQUEST)
        name = os.path.basename(self.headers.get("X-Filename") or "upload.mp4")
        suffix = Path(name).suffix.lower()
        if suffix not in VIDEO_EXT:
            return self._json({"error": f"Unsupported file type '{suffix}'."}, HTTPStatus.BAD_REQUEST)
        data = self.rfile.read(length)
        t0 = time.time()
        try:
            if STATE["mock"]:
                result = mock_predict(data, name)
            else:
                fd, tmp = tempfile.mkstemp(suffix=suffix)
                try:
                    with os.fdopen(fd, "wb") as f:
                        f.write(data)
                    with LOCK:
                        result = predict_video(tmp)
                finally:
                    try:
                        os.remove(tmp)
                    except OSError:
                        pass
        except Exception as exc:  # report decode / model errors to the UI
            traceback.print_exc()
            return self._json({"error": str(exc)}, HTTPStatus.UNPROCESSABLE_ENTITY)
        result.update(seconds=round(time.time() - t0, 2), filename=name, device=STATE["device"])
        return self._json(result)


def main():
    ap = argparse.ArgumentParser(description="FightSense violence-detection UI")
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--mock", action="store_true", help="fake scores, for previewing the UI without torch")
    args = ap.parse_args()

    if args.mock:
        STATE.update(ready=True, loading=False, mock=True, device="mock", threshold=0.3, checkpoint="mock")
    else:
        def loader():
            try:
                load_model()
            except Exception as exc:
                traceback.print_exc()
                STATE.update(loading=False, error=f"{type(exc).__name__}: {exc}")
        threading.Thread(target=loader, daemon=True).start()

    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"[FightSense] Open http://localhost:{args.port}  (Ctrl+C to stop)")
    print(f"[FightSense] Reading checkpoints and thresholds from {WORK}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
