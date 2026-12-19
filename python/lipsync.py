"""
Audio-to-Viseme Lip-Sync Extractor
Analyzes a WAV file frame-by-frame at target FPS and returns smooth
5-state mouth visemes ('closed', 'narrow', 'open', 'wide', 'o') using
RMS energy + zero-crossing rate (distinguishes open vowels from closed/rounded sounds).
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
import soundfile as sf


def extract_visemes(wav_path: Path, fps: int = 30) -> tuple[float, list[str]]:
    data, sr = sf.read(str(wav_path), dtype="float32")
    if data.ndim > 1:
        data = data.mean(axis=1)

    duration_sec = len(data) / float(sr)
    num_frames = max(1, int(np.ceil(duration_sec * fps)))
    samples_per_frame = sr / float(fps)

    rms_vals = np.zeros(num_frames, dtype=np.float32)
    zcr_vals = np.zeros(num_frames, dtype=np.float32)

    for i in range(num_frames):
        s0 = int(i * samples_per_frame)
        s1 = min(len(data), int((i + 1) * samples_per_frame))
        chunk = data[s0:s1]
        if len(chunk) == 0:
            continue
        rms_vals[i] = float(np.sqrt(np.mean(chunk * chunk)))
        crossings = np.sum(np.abs(np.diff(np.signbit(chunk))))
        zcr_vals[i] = float(crossings) / max(1, len(chunk))

    peak = float(np.percentile(rms_vals, 96)) if len(rms_vals) else 1.0
    peak = max(peak, 1e-4)
    norm_rms = np.clip(rms_vals / peak, 0.0, 1.4)

    # Light temporal smoothing so mouth doesn't flicker unnaturally
    if len(norm_rms) >= 3:
        kernel = np.array([0.2, 0.6, 0.2], dtype=np.float32)
        norm_rms = np.convolve(norm_rms, kernel, mode="same")

    visemes: list[str] = []
    for i in range(num_frames):
        e = float(norm_rms[i])
        z = float(zcr_vals[i])
        if e < 0.085:
            v = "closed"
        elif e < 0.24:
            v = "narrow"
        elif e < 0.52:
            v = "o" if z < 0.055 else "open"
        else:
            v = "o" if z < 0.045 else "wide"
        visemes.append(v)

    return duration_sec, visemes
