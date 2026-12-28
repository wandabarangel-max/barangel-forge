"""Kaggle notebook starter for reproducible model evaluation.

Run manually in a Kaggle notebook with an accelerator enabled. This is a
research/evaluation notebook script, not a persistent web server.
"""
from pathlib import Path
import json, os, platform, subprocess, time

OUT = Path("/kaggle/working/barangel-research")
OUT.mkdir(parents=True, exist_ok=True)

report = {
    "project": "barAngel AI Research Centre",
    "purpose": "bounded model evaluation",
    "started_unix": time.time(),
    "python": platform.python_version(),
    "platform": platform.platform(),
    "gpu": None,
    "notes": [
        "Use only datasets and checkpoints whose terms permit this experiment.",
        "Do not expose a notebook as a permanent public inference API.",
        "Do not save tokens, private keys, or restricted model weights in outputs."
    ]
}
try:
    import torch
    report["torch"] = torch.__version__
    report["cuda_available"] = torch.cuda.is_available()
    if torch.cuda.is_available():
        report["gpu"] = torch.cuda.get_device_name(0)
        report["gpu_memory_total_bytes"] = torch.cuda.get_device_properties(0).total_memory
except Exception as exc:
    report["torch_error"] = str(exc)

(OUT / "environment-report.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
print(f"Research outputs: {OUT}")
