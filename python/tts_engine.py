"""
On-Device English TTS Engine (plus optional Gemini TTS via GEMINI_API_KEY)
Backends:
  1. 'parler'    — 100% on-device ungated Parler-TTS (parler-tts/parler-tts-mini-v1.1)
                   Supports expressive English acting prompts on CUDA GPU or CPU.
  2. 'local-mms' — 100% on-device ungated Meta MMS-TTS (facebook/mms-tts-eng)
                   Lightweight, fast offline English synthesis.
  3. 'gemini'    — Optional cloud TTS (gemini-2.5-flash-preview-tts) when GEMINI_API_KEY is set.
  4. 'edge'      — Optional fast English neural fallback via edge-tts.
"""
from __future__ import annotations

import asyncio
import os
import re
import subprocess
import tempfile
import wave
from pathlib import Path
from typing import Any, Optional

import numpy as np
import soundfile as sf

from config import get_gemini_api_key, load_settings

# Named speaker presets for parler-tts-mini-v1.1 (English, ungated)
PARLER_SPEAKERS: dict[str, str] = {
    "narrator": "Jon",
    "male": "Jon",
    "female": "Lea",
    "elder": "Gary",
    "child": "Jenna",
}

DEFAULT_PARLER_PROMPTS: dict[str, str] = {
    "narrator": "{speaker}'s voice is clear, warm, and well-paced with natural storytelling inflection, recorded very close-up in a silent studio with no background noise.",
    "male": "{speaker}'s voice is natural, clear, and expressive with moderate pacing, recorded in a clean studio with no noise.",
    "female": "{speaker}'s voice is clear, expressive, and natural at a moderate pace, recorded very close-up with crisp studio quality.",
    "elder": "{speaker}'s voice is deep, calm, and slightly slower with thoughtful pauses, recorded cleanly with no background noise.",
    "child": "{speaker}'s voice is bright, lively, and slightly faster with clear articulation in a quiet studio.",
    "whisper": "{speaker}'s voice is soft, hushed, and slow with calm suspense, recorded very close-up with no background noise.",
}

GEMINI_VOICES: dict[str, str] = {
    "narrator": "Charon",
    "male": "Puck",
    "female": "Aoede",
    "elder": "Enceladus",
    "child": "Leda",
}

EDGE_EN_VOICES: dict[str, str] = {
    "narrator": "en-US-AndrewMultilingualNeural",
    "male": "en-US-BrianNeural",
    "female": "en-US-EmmaMultilingualNeural",
    "elder": "en-GB-RyanNeural",
    "child": "en-US-AnaNeural",
}

FX_FILTERS: dict[str, str] = {
    "normal": "highpass=f=75,acompressor=threshold=-18dB:ratio=2.4:attack=10:release=120,loudnorm=I=-16:TP=-1.5:LRA=9",
    "warm": "highpass=f=65,equalizer=f=180:width_type=o:width=1.4:g=3.0,equalizer=f=3400:width_type=o:width=1.2:g=-1.5,acompressor=threshold=-18dB:ratio=2.4,loudnorm=I=-16:TP=-1.5:LRA=9",
    "bright": "highpass=f=100,equalizer=f=3000:width_type=o:width=1.5:g=2.2,loudnorm=I=-16:TP=-1.5:LRA=9",
    "echo": "highpass=f=150,aecho=0.88:0.50:48|115:0.24|0.12,loudnorm=I=-17:TP=-1.5:LRA=11",
    "phone": "highpass=f=320,lowpass=f=3400,acompressor=threshold=-20dB:ratio=3.5,loudnorm=I=-17:TP=-1.5:LRA=10",
    "memory": "highpass=f=240,lowpass=f=3800,aecho=0.88:0.60:72|155:0.28|0.14,loudnorm=I=-17:TP=-1.5:LRA=11",
}

_PARLER_CACHE: dict[str, Any] = {}
_MMS_CACHE: dict[str, Any] = {}


def _split_clauses(text: str, max_chars: int = 135) -> list[str]:
    text = text.strip()
    if len(text) <= max_chars:
        return [text]
    parts = re.split(r"(?<=[.!?…])\s+", text)
    chunks: list[str] = []
    buf = ""
    for p in parts:
        if not p.strip():
            continue
        if buf and len(buf) + len(p) + 1 > max_chars:
            chunks.append(buf.strip())
            buf = p
        else:
            buf = f"{buf} {p}".strip()
    if buf:
        chunks.append(buf.strip())
    return chunks or [text]


def _get_parler():
    if "model" in _PARLER_CACHE:
        return _PARLER_CACHE["model"], _PARLER_CACHE["tokenizer"], _PARLER_CACHE["device"]

    import torch
    from parler_tts import ParlerTTSForConditionalGeneration
    from transformers import AutoTokenizer

    settings = load_settings()
    model_id = settings.get("parlerModel", "parler-tts/parler-tts-mini-v1.1")
    pref_dev = settings.get("device", "auto")
    device = ("cuda:0" if torch.cuda.is_available() else "cpu") if pref_dev == "auto" else pref_dev
    dtype = torch.float16 if device.startswith("cuda") else torch.float32

    print(f"[parler] Loading on-device model {model_id} on {device} ({dtype})...")
    model = ParlerTTSForConditionalGeneration.from_pretrained(model_id, torch_dtype=dtype).to(device)
    model.eval()
    tokenizer = AutoTokenizer.from_pretrained(model_id)

    _PARLER_CACHE["model"] = model
    _PARLER_CACHE["tokenizer"] = tokenizer
    _PARLER_CACHE["device"] = device
    return model, tokenizer, device


def _synth_parler(
    text: str,
    out_raw_wav: Path,
    role: str,
    style_prompt: Optional[str] = None,
    voice: Optional[str] = None,
) -> None:
    import torch

    model, tokenizer, device = _get_parler()
    speaker = voice or PARLER_SPEAKERS.get(role, "Jon")
    if style_prompt and style_prompt.strip():
        description = style_prompt.strip()
        if speaker.lower() not in description.lower():
            description = f"{speaker}: {description}"
    else:
        tpl = DEFAULT_PARLER_PROMPTS.get(role, DEFAULT_PARLER_PROMPTS["narrator"])
        description = tpl.format(speaker=speaker)

    sr = int(model.config.sampling_rate)
    desc_tokens = tokenizer(description, return_tensors="pt").to(device)
    pause_samples = np.zeros(int(sr * 0.2), dtype=np.float32)

    segments: list[np.ndarray] = []
    clauses = _split_clauses(text)
    with torch.inference_mode():
        for idx, clause in enumerate(clauses):
            prompt_tokens = tokenizer(clause, return_tensors="pt").to(device)
            generation = model.generate(
                input_ids=desc_tokens.input_ids,
                attention_mask=desc_tokens.attention_mask,
                prompt_input_ids=prompt_tokens.input_ids,
                prompt_attention_mask=prompt_tokens.attention_mask,
                do_sample=True,
                temperature=0.85,
            )
            segments.append(generation.cpu().float().numpy().squeeze())
            if idx < len(clauses) - 1:
                segments.append(pause_samples)

    combined = np.concatenate(segments) if segments else np.zeros(sr // 2, dtype=np.float32)
    sf.write(str(out_raw_wav), combined, sr, subtype="PCM_16")


def _synth_local_mms(text: str, out_raw_wav: Path) -> None:
    import torch
    from transformers import AutoTokenizer, VitsModel

    repo = "facebook/mms-tts-eng"
    device = "cuda:0" if torch.cuda.is_available() else "cpu"
    if repo not in _MMS_CACHE:
        print(f"[local-mms] Loading on-device model {repo} on {device}...")
        tok = AutoTokenizer.from_pretrained(repo)
        mod = VitsModel.from_pretrained(repo).to(device)
        mod.eval()
        _MMS_CACHE[repo] = (mod, tok, device)
    mod, tok, device = _MMS_CACHE[repo]

    sr = int(mod.config.sampling_rate)
    pause = np.zeros(int(sr * 0.2), dtype=np.float32)
    segments: list[np.ndarray] = []
    clauses = _split_clauses(text, max_chars=140)
    with torch.inference_mode():
        for idx, clause in enumerate(clauses):
            inputs = tok(clause, return_tensors="pt").to(device)
            out = mod(**inputs).waveform.squeeze().cpu().float().numpy()
            segments.append(out)
            if idx < len(clauses) - 1:
                segments.append(pause)
    combined = np.concatenate(segments) if segments else np.zeros(sr // 2, dtype=np.float32)
    sf.write(str(out_raw_wav), combined, sr, subtype="PCM_16")


def _synth_gemini(
    text: str,
    out_raw_wav: Path,
    role: str,
    style_prompt: Optional[str] = None,
    voice: Optional[str] = None,
    api_key: Optional[str] = None,
) -> None:
    key = api_key or get_gemini_api_key()
    if not key:
        raise RuntimeError(
            "GEMINI_API_KEY is not set. Add GEMINI_API_KEY=... to .env or use an on-device backend ('parler' or 'local-mms')."
        )

    from google import genai
    from google.genai import types

    settings = load_settings()
    model_name = settings.get("geminiModel", "gemini-2.5-flash-preview-tts")
    voice_name = voice or GEMINI_VOICES.get(role, "Charon")
    acting = (style_prompt or "Speak naturally with clear, expressive narration").strip()

    client = genai.Client(api_key=key)
    response = client.models.generate_content(
        model=model_name,
        contents=f"{acting}:\n{text}",
        config=types.GenerateContentConfig(
            response_modalities=["AUDIO"],
            speech_config=types.SpeechConfig(
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=voice_name)
                )
            ),
        ),
    )

    pcm_bytes = None
    for cand in response.candidates or []:
        for part in cand.content.parts or []:
            if getattr(part, "inline_data", None) and part.inline_data.data:
                pcm_bytes = part.inline_data.data
                break
        if pcm_bytes:
            break

    if not pcm_bytes:
        raise RuntimeError("Gemini TTS returned no audio data.")

    with wave.open(str(out_raw_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(24000)
        wf.writeframes(pcm_bytes)


async def _synth_edge_async(text: str, voice: str, out_mp3: Path, rate: str, pitch: str) -> None:
    import edge_tts

    comm = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
    await comm.save(str(out_mp3))


def _run_ffmpeg(args: list[str]) -> None:
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *args]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg failed: {res.stderr}")


def synthesize_line(
    text: str,
    out_wav: Path,
    role: str = "narrator",
    voice: Optional[str] = None,
    backend: Optional[str] = None,
    rate: str = "+0%",
    pitch: str = "+0Hz",
    fx: str = "normal",
    style_prompt: Optional[str] = None,
    gemini_api_key: Optional[str] = None,
) -> Path:
    """Synthesize one English dialogue/narration line to clean 48kHz mono WAV."""
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    settings = load_settings()
    chosen_backend = backend or settings.get("ttsBackend", "parler")

    with tempfile.TemporaryDirectory() as tmp:
        raw_audio = Path(tmp) / ("raw.mp3" if chosen_backend == "edge" else "raw.wav")

        if chosen_backend == "parler":
            _synth_parler(text=text, out_raw_wav=raw_audio, role=role, style_prompt=style_prompt, voice=voice)
        elif chosen_backend == "local-mms":
            _synth_local_mms(text=text, out_raw_wav=raw_audio)
        elif chosen_backend == "gemini":
            _synth_gemini(
                text=text,
                out_raw_wav=raw_audio,
                role=role,
                style_prompt=style_prompt,
                voice=voice,
                api_key=gemini_api_key,
            )
        elif chosen_backend == "edge":
            chosen_voice = voice or EDGE_EN_VOICES.get(role, EDGE_EN_VOICES["narrator"])
            asyncio.run(_synth_edge_async(text, chosen_voice, raw_audio, rate=rate, pitch=pitch))
        else:
            raise ValueError(f"Unknown TTS backend: {chosen_backend}")

        af = FX_FILTERS.get(fx, FX_FILTERS["normal"])
        full_af = (
            f"silenceremove=start_periods=1:start_silence=0.06:start_threshold=-46dB,"
            f"areverse,silenceremove=start_periods=1:start_silence=0.06:start_threshold=-46dB,areverse,"
            f"{af}"
        )
        _run_ffmpeg(["-i", str(raw_audio), "-ar", "48000", "-ac", "1", "-af", full_af, str(out_wav)])

    return out_wav


if __name__ == "__main__":
    import sys

    backend_arg = sys.argv[1] if len(sys.argv) > 1 else "local-mms"
    target = Path("out/tts_check") / f"test_en_{backend_arg}.wav"
    synthesize_line(
        "Every great animated story begins with a single clear frame and a voice that brings it to life.",
        target,
        role="narrator",
        backend=backend_arg,
        fx="normal",
    )
    print(f"OK [{backend_arg}:en] -> {target} ({os.path.getsize(target)} bytes)")
