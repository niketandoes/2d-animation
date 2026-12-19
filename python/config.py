"""
Engine Configuration & .env Loader (Headless CLI — No UI)
"""
from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parent.parent
ENV_PATH = PROJECT_ROOT / ".env"
SETTINGS_PATH = PROJECT_ROOT / "config" / "engine_settings.json"

DEFAULT_SETTINGS: dict[str, Any] = {
    "ttsBackend": "parler",  # "parler" (on-device expressive EN) | "local-mms" (fast on-device EN) | "gemini" | "edge"
    "parlerModel": "parler-tts/parler-tts-mini-v1.1",
    "geminiModel": "gemini-2.5-flash-preview-tts",
    "device": "auto",  # "auto" | "cuda" | "cpu"
    "defaultFps": 30,
    "renderConcurrency": 6,
}


def load_env() -> dict[str, str]:
    values: dict[str, str] = {}
    if ENV_PATH.exists():
        for raw_line in ENV_PATH.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            values[k] = v
            os.environ.setdefault(k, v)
    return values


def get_gemini_api_key() -> str:
    env = load_env()
    return os.environ.get("GEMINI_API_KEY") or env.get("GEMINI_API_KEY", "")


def load_settings() -> dict[str, Any]:
    SETTINGS_PATH.parent.mkdir(parents=True, exist_ok=True)
    if not SETTINGS_PATH.exists():
        SETTINGS_PATH.write_text(json.dumps(DEFAULT_SETTINGS, indent=2), encoding="utf-8")
        return dict(DEFAULT_SETTINGS)
    try:
        data = json.loads(SETTINGS_PATH.read_text(encoding="utf-8"))
        merged = dict(DEFAULT_SETTINGS)
        merged.update(data)
        return merged
    except Exception:
        return dict(DEFAULT_SETTINGS)


def get_runtime_status() -> dict[str, Any]:
    info: dict[str, Any] = {
        "torchInstalled": False,
        "cudaAvailable": False,
        "gpuName": None,
        "parlerInstalled": False,
        "genaiInstalled": False,
        "hasGeminiKey": bool(get_gemini_api_key()),
    }
    try:
        import torch

        info["torchInstalled"] = True
        info["cudaAvailable"] = bool(torch.cuda.is_available())
        if info["cudaAvailable"]:
            info["gpuName"] = torch.cuda.get_device_name(0)
    except Exception:
        pass
    try:
        import parler_tts  # noqa: F401

        info["parlerInstalled"] = True
    except Exception:
        pass
    try:
        from google import genai  # noqa: F401

        info["genaiInstalled"] = True
    except Exception:
        pass
    return info
