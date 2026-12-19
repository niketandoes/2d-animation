"""
Neutral, Multi-Genre Procedural BGM & Spot SFX Synthesizer (100% On-Device Fallback)
Provides genre-agnostic background music pads and spot sound effects when no custom
royalty-free audio stems are placed in assets/audio/bgm/ or assets/audio/sfx/.
"""
from __future__ import annotations

import numpy as np
from scipy.signal import butter, filtfilt

SR = 48000


def _bandpass(sig: np.ndarray, low: float, high: float, order: int = 3) -> np.ndarray:
    nyq = 0.5 * SR
    b, a = butter(order, [max(1.0, low) / nyq, min(nyq - 10.0, high) / nyq], btype="band")
    return filtfilt(b, a, sig).astype(np.float32)


def _lowpass(sig: np.ndarray, cutoff: float, order: int = 3) -> np.ndarray:
    nyq = 0.5 * SR
    b, a = butter(order, min(nyq - 10.0, cutoff) / nyq, btype="low")
    return filtfilt(b, a, sig).astype(np.float32)


def _fade(sig: np.ndarray, fade_sec: float = 0.6) -> np.ndarray:
    n = len(sig)
    f = min(int(fade_sec * SR), n // 3)
    if f <= 0:
        return sig
    env = np.linspace(0.0, 1.0, f, dtype=np.float32)
    out = sig.copy()
    out[:f] *= env
    out[-f:] *= env[::-1]
    return out


# ---------------- BACKGROUND MUSIC GENERATORS (Stage 6) ---------------- #
def synth_music_warm_pad(duration_sec: float, root_hz: float = 130.81) -> np.ndarray:
    """Gentle warm major-9th ambient pad (great for explainers, uplifting, everyday stories)."""
    n = int(duration_sec * SR)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    ratios = [1.0, 1.25, 1.5, 1.875, 2.25]  # C, E, G, B, D
    sig = np.zeros(n, dtype=np.float32)
    for i, r in enumerate(ratios):
        lfo = 0.72 + 0.28 * np.sin(2 * np.pi * (0.11 + i * 0.03) * t + i)
        sig += (np.sin(2 * np.pi * (root_hz * r) * t) * lfo * (0.22 / (i * 0.4 + 1.0))).astype(np.float32)
    return _fade(_lowpass(sig, 1400) * 0.22, 0.8)


def synth_music_upbeat_pulse(duration_sec: float, bpm: float = 112.0, root_hz: float = 146.83) -> np.ndarray:
    """Light rhythmic synth pulse (great for tech, comedy, energetic explainers)."""
    n = int(duration_sec * SR)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    beat = 60.0 / bpm
    step = (t / (beat / 2.0)).astype(np.int32)
    notes = np.array([1.0, 1.25, 1.5, 2.0, 1.5, 1.25, 1.125, 1.5], dtype=np.float32)
    freqs = root_hz * notes[step % len(notes)]
    phase = 2 * np.pi * np.cumsum(freqs) / SR
    local_t = np.mod(t, beat / 2.0)
    pluck_env = np.exp(-local_t * 9.0)
    arp = np.sin(phase) * pluck_env * 0.16
    bass = np.sin(2 * np.pi * (root_hz * 0.5) * t) * (0.5 + 0.5 * np.exp(-np.mod(t, beat) * 6.0)) * 0.14
    return _fade(_lowpass((arp + bass).astype(np.float32), 2200), 0.5)


def synth_music_melancholy_pad(duration_sec: float, root_hz: float = 110.0) -> np.ndarray:
    """Soft minor atmospheric pad (great for drama, history, reflective stories)."""
    n = int(duration_sec * SR)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    ratios = [1.0, 1.189, 1.5, 1.782]  # minor 7th
    sig = np.zeros(n, dtype=np.float32)
    for i, r in enumerate(ratios):
        lfo = 0.75 + 0.25 * np.sin(2 * np.pi * (0.09 + i * 0.025) * t + i * 1.1)
        sig += (np.sin(2 * np.pi * (root_hz * r) * t) * lfo * (0.24 / (i * 0.35 + 1.0))).astype(np.float32)
    return _fade(_lowpass(sig, 1100) * 0.22, 0.9)


def synth_music_tension_drone(duration_sec: float, root_hz: float = 55.0) -> np.ndarray:
    """Deep cinematic suspense drone (great for mystery, sci-fi, thriller)."""
    n = int(duration_sec * SR)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    s = (
        0.50 * np.sin(2 * np.pi * root_hz * t)
        + 0.26 * np.sin(2 * np.pi * (root_hz * 1.5) * t + 0.4)
        + 0.16 * np.sin(2 * np.pi * (root_hz * 1.189) * t)
        + 0.08 * np.sin(2 * np.pi * (root_hz * 2.005) * t)
    )
    lfo = 0.78 + 0.22 * np.sin(2 * np.pi * 0.2 * t)
    return _fade((s * lfo * 0.16).astype(np.float32), 0.8)


# ---------------- AMBIENT & SPOT SFX GENERATORS (Stage 7) ---------------- #
def synth_ambient_breeze(duration_sec: float, seed: int = 7) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(duration_sec * SR)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    bed = _bandpass(rng.standard_normal(n).astype(np.float32), 200, 950)
    swell = 0.65 + 0.35 * np.sin(2 * np.pi * 0.17 * t)
    return _fade((bed * swell * 0.09).astype(np.float32), 0.5)


def synth_ambient_night(duration_sec: float, seed: int = 11) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(duration_sec * SR)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    bed = _bandpass(rng.standard_normal(n).astype(np.float32), 140, 560) * 0.11
    crickets = np.sin(2 * np.pi * 4250 * t) * (np.sin(2 * np.pi * 24 * t) > 0.2)
    gate = (np.sin(2 * np.pi * 0.9 * t) > 0.35).astype(np.float32)
    return _fade((bed + crickets * gate * 0.012).astype(np.float32), 0.5)


def synth_ambient_room(duration_sec: float, seed: int = 19) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(duration_sec * SR)
    return _fade(_lowpass(rng.standard_normal(n).astype(np.float32), 260) * 0.035, 0.4)


def synth_sfx_whoosh(duration_sec: float = 0.55) -> np.ndarray:
    rng = np.random.default_rng(21)
    n = int(duration_sec * SR)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    env = np.sin(np.pi * t / duration_sec) ** 1.6
    noise = _bandpass(rng.standard_normal(n).astype(np.float32), 280, 2600)
    return (noise * env * 0.42).astype(np.float32)


def synth_sfx_pop(duration_sec: float = 0.14) -> np.ndarray:
    n = int(duration_sec * SR)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    freq = 280.0 + 520.0 * np.exp(-t * 36.0)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    return (np.sin(phase) * np.exp(-t * 28.0) * 0.45).astype(np.float32)


def synth_sfx_chime(duration_sec: float = 1.2, freq_hz: float = 880.0) -> np.ndarray:
    n = int(duration_sec * SR)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    sig = (
        0.55 * np.sin(2 * np.pi * freq_hz * t) * np.exp(-t * 3.4)
        + 0.30 * np.sin(2 * np.pi * (freq_hz * 1.5) * t) * np.exp(-t * 4.8)
        + 0.15 * np.sin(2 * np.pi * (freq_hz * 2.0) * t) * np.exp(-t * 6.0)
    )
    return (sig * 0.38).astype(np.float32)


def synth_sfx_footsteps(duration_sec: float = 3.0, step_rate: float = 1.9) -> np.ndarray:
    rng = np.random.default_rng(31)
    n = int(duration_sec * SR)
    out = np.zeros(n, dtype=np.float32)
    step_interval = 1.0 / max(0.5, step_rate)
    t_step = 0.05
    while t_step < duration_sec:
        s0 = int(t_step * SR)
        length = int(0.09 * SR)
        if s0 + length < n:
            lt = np.linspace(0, 0.09, length, endpoint=False)
            tap = _bandpass(rng.standard_normal(length).astype(np.float32), 180, 1400) * np.exp(-lt * 42.0)
            out[s0 : s0 + length] += tap * 0.28
        t_step += step_interval
    return out


def synth_sfx_heartbeat(duration_sec: float, bpm: float = 80.0) -> np.ndarray:
    n = int(duration_sec * SR)
    out = np.zeros(n, dtype=np.float32)
    beat_sec = 60.0 / bpm
    t_beat = 0.0
    while t_beat < duration_sec:
        for offset, amp, f0 in [(0.0, 0.55, 58.0), (0.21, 0.36, 48.0)]:
            start = int((t_beat + offset) * SR)
            length = int(0.18 * SR)
            if start + length < n:
                lt = np.linspace(0, 0.18, length, endpoint=False)
                thump = np.sin(2 * np.pi * (f0 * np.exp(-lt * 5.0)) * lt) * np.exp(-lt * 19.0)
                out[start : start + length] += (thump * amp).astype(np.float32)
        t_beat += beat_sec
    return out


def synth_sfx_riser(duration_sec: float = 2.0) -> np.ndarray:
    n = int(duration_sec * SR)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    progress = t / max(0.01, duration_sec)
    freq = 65.0 + 340.0 * (progress ** 2.2)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    tone = np.sin(phase) * 0.35 + np.sin(phase * 1.503) * 0.2
    rng = np.random.default_rng(42)
    air = _bandpass(rng.standard_normal(n).astype(np.float32), 400, 3200) * 0.28
    env = (progress ** 2.0) * np.minimum(1.0, (duration_sec - t) / 0.08)
    return ((tone + air) * env * 0.42).astype(np.float32)


def synth_sfx_impact(duration_sec: float = 1.6) -> np.ndarray:
    n = int(duration_sec * SR)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    freq = 92.0 * np.exp(-t * 2.4) + 28.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sub = np.sin(phase) * np.exp(-t * 2.2)
    rng = np.random.default_rng(13)
    punch = _lowpass(rng.standard_normal(n).astype(np.float32), 260) * np.exp(-t * 14.0)
    return (sub * 0.65 + punch * 0.55).astype(np.float32)
