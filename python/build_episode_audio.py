"""
Headless Episode Audio Builder & Studio Mixer (Stages 5, 6, and 7)
  - Stage 5 (Voiceover + Lip-Sync): Synthesizes English voice lines on-device ('parler' or 'local-mms',
    or optional 'gemini'/'edge'), extracts frame-accurate visemes, and auto-aligns shot durations.
  - Stage 6 (Background Music): Places bgmTracks (custom assets/audio/bgm/* or multi-genre synth pads)
    with smooth automatic sidechain ducking under speech.
  - Stage 7 (Spot SFX): Places sfxCues at exact timestamps (custom assets/audio/sfx/* or procedural SFX)
    and masters final stereo master.wav to -14 LUFS.
"""
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Optional

import numpy as np
import soundfile as sf

from config import PROJECT_ROOT, load_settings
from lipsync import extract_visemes
from sfx_synth import (
    SR,
    synth_ambient_breeze,
    synth_ambient_night,
    synth_ambient_room,
    synth_music_melancholy_pad,
    synth_music_tension_drone,
    synth_music_upbeat_pulse,
    synth_music_warm_pad,
    synth_sfx_chime,
    synth_sfx_footsteps,
    synth_sfx_heartbeat,
    synth_sfx_impact,
    synth_sfx_pop,
    synth_sfx_riser,
    synth_sfx_whoosh,
)
from tts_engine import synthesize_line


def _load_custom_stem(stem_path: Path, target_dur: float) -> Optional[np.ndarray]:
    if not stem_path.exists():
        return None
    with tempfile.TemporaryDirectory() as tmp:
        tmp_wav = Path(tmp) / "stem.wav"
        res = subprocess.run(
            ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(stem_path), "-ar", str(SR), "-ac", "2", str(tmp_wav)],
            capture_output=True,
            text=True,
        )
        if res.returncode != 0:
            return None
        data, _ = sf.read(str(tmp_wav), dtype="float32")
    if data.ndim == 1:
        data = np.stack([data, data], axis=1)
    needed = int(round(target_dur * SR))
    if len(data) == 0:
        return None
    if len(data) < needed:
        data = np.tile(data, (int(np.ceil(needed / len(data))), 1))
    data = data[:needed]
    fade = min(int(0.25 * SR), needed // 4)
    if fade > 0:
        ramp = np.linspace(0.0, 1.0, fade, dtype=np.float32)[:, None]
        data[:fade] *= ramp
        data[-fade:] *= ramp[::-1]
    return data.astype(np.float32)


def _find_custom_asset(kind: str, custom_file: Optional[str] = None) -> Optional[Path]:
    audio_root = PROJECT_ROOT / "assets" / "audio"
    if custom_file:
        p = audio_root / custom_file
        if p.exists():
            return p
    for folder in ["bgm", "sfx"]:
        for ext in [".wav", ".mp3", ".ogg", ".flac"]:
            cand = audio_root / folder / f"{kind}{ext}"
            if cand.exists():
                return cand
    return None


def place_stereo(track: np.ndarray, clip: np.ndarray, start_sec: float, gain: float = 1.0, pan: float = 0.0) -> None:
    if clip.ndim == 1:
        angle = (np.clip(pan, -1.0, 1.0) + 1.0) * (np.pi / 4.0)
        stereo = np.stack([clip * float(np.cos(angle)), clip * float(np.sin(angle))], axis=1)
    else:
        stereo = clip

    s0 = int(round(start_sec * SR))
    if s0 >= len(track):
        return
    if s0 < 0:
        stereo = stereo[-s0:]
        s0 = 0
    end = min(len(track), s0 + len(stereo))
    track[s0:end] += stereo[: end - s0] * gain


def resolve_storyboard_to_active(ep_dir: Path, timeline: Optional[dict] = None) -> Path:
    """Merge storyboard.json + optional audio_timeline.json into src/active_episode.json."""
    storyboard_path = ep_dir / "storyboard.json"
    if not storyboard_path.exists():
        raise FileNotFoundError(f"Missing storyboard.json in {ep_dir}")

    sb = json.loads(storyboard_path.read_text(encoding="utf-8"))
    if timeline is None:
        tl_path = ep_dir / "audio_timeline.json"
        if tl_path.exists():
            timeline = json.loads(tl_path.read_text(encoding="utf-8"))

    lines_by_id = {l["id"]: l for l in (timeline["lines"] if timeline else [])}
    scenes_by_id = sb.get("scenes", {})

    resolved_shots = []
    cursor = 0.0
    for shot in sb.get("shots", []):
        s = dict(shot)
        # Allow referencing a named scene from storyboard.scenes
        scene_ref = s.pop("sceneId", None)
        if scene_ref and scene_ref in scenes_by_id and "scenery" not in s:
            s["scenery"] = scenes_by_id[scene_ref]
        elif "scenery" in s and "palette" not in s["scenery"]:
            s["scenery"] = {**s["scenery"], "palette": sb["palette"]}

        line_ref = s.pop("syncToLine", None)
        pad_after = float(s.pop("padAfterSec", 0.4))
        if line_ref and line_ref in lines_by_id:
            target_end = lines_by_id[line_ref]["endSec"] + pad_after
            s["durationSec"] = round(max(1.2, target_end - cursor), 3)
        elif s.pop("fillRemaining", False) and timeline:
            s["durationSec"] = round(max(1.8, timeline["totalDurationSec"] - cursor), 3)
        cursor += float(s.get("durationSec", 3.0))
        resolved_shots.append(s)

    manifest = {
        "id": sb["id"],
        "title": sb.get("title", sb["id"]),
        "fps": (timeline["fps"] if timeline else sb.get("fps", 30)),
        "palette": sb["palette"],
        "showSubtitles": sb.get("showSubtitles", True),
        "characters": sb.get("characters", {}),
        "scenes": scenes_by_id,
        "shots": resolved_shots,
        **({"audioTimeline": timeline} if timeline else {}),
    }
    active_path = PROJECT_ROOT / "src" / "active_episode.json"
    active_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    return active_path


def _resolve_cue_time(cue: dict, timeline_lines: list[dict]) -> float:
    if "atLineEnd" in cue:
        ref = next(l for l in timeline_lines if l["id"] == cue["atLineEnd"])
        return ref["endSec"] + float(cue.get("offsetSec", 0.0))
    if "atLineStart" in cue:
        ref = next(l for l in timeline_lines if l["id"] == cue["atLineStart"])
        return ref["startSec"] + float(cue.get("offsetSec", 0.0))
    return float(cue.get("startSec", 0.0))


def build_episode(script_path: Path, backend_override: Optional[str] = None) -> dict:
    spec = json.loads(script_path.read_text(encoding="utf-8"))
    ep_id = spec["id"]
    ep_dir = script_path.parent
    settings = load_settings()
    fps = int(spec.get("fps", settings.get("defaultFps", 30)))
    backend = backend_override or spec.get("ttsBackend") or settings.get("ttsBackend", "parler")

    lines_dir = PROJECT_ROOT / "out" / "voice_cache" / ep_id
    lines_dir.mkdir(parents=True, exist_ok=True)

    timeline_lines = []
    voice_clips: list[tuple[float, np.ndarray, float]] = []
    cursor_sec = float(spec.get("initialPadSec", 0.45))

    print(f"[audio] Building episode '{ep_id}' using backend='{backend}' ({len(spec.get('lines', []))} lines)")

    for idx, item in enumerate(spec.get("lines", []), start=1):
        line_id = item["id"]
        wav_path = lines_dir / f"{line_id}.wav"
        print(f"  [{idx}/{len(spec['lines'])}] Synthesizing {line_id} ({item.get('role','narrator')})...")
        synthesize_line(
            text=item["text"],
            out_wav=wav_path,
            role=item.get("role", "narrator"),
            voice=item.get("voice"),
            backend=item.get("ttsBackend") or backend,
            rate=item.get("rate", "+0%"),
            pitch=item.get("pitch", "+0Hz"),
            fx=item.get("fx", "normal"),
            style_prompt=item.get("stylePrompt"),
        )
        duration_sec, visemes = extract_visemes(wav_path, fps=fps)
        audio_data, clip_sr = sf.read(str(wav_path), dtype="float32")
        if clip_sr != SR:
            raise RuntimeError(f"Expected {SR}Hz WAV, got {clip_sr}Hz")
        if audio_data.ndim > 1:
            audio_data = audio_data.mean(axis=1)

        lead_in = float(item.get("leadInSec", 0.0))
        pause_after = float(item.get("pauseAfterSec", 0.45))
        start_sec = cursor_sec + lead_in
        end_sec = start_sec + duration_sec
        pan = float(item.get("pan", 0.0))

        voice_clips.append((start_sec, audio_data, pan))
        timeline_lines.append(
            {
                "id": line_id,
                "speaker": item["speaker"],
                "language": item.get("language", "en"),
                "text": item["text"],
                "startSec": round(start_sec, 4),
                "endSec": round(end_sec, 4),
                "durationSec": round(duration_sec, 4),
                "visemes": visemes,
            }
        )
        cursor_sec = end_sec + pause_after

    outro_pad = float(spec.get("outroPadSec", 2.0))
    total_sec = round(max(cursor_sec + outro_pad, float(spec.get("minDurationSec", 0.0))), 3)
    n_samples = int(np.ceil(total_sec * SR))

    voice_bus = np.zeros((n_samples, 2), dtype=np.float32)
    bgm_bus = np.zeros((n_samples, 2), dtype=np.float32)
    sfx_bus = np.zeros((n_samples, 2), dtype=np.float32)

    speech_mask = np.zeros(n_samples, dtype=np.float32)
    for start_sec, clip, pan in voice_clips:
        place_stereo(voice_bus, clip, start_sec, gain=1.0, pan=pan)
        s0 = max(0, int((start_sec - 0.14) * SR))
        s1 = min(n_samples, int((start_sec + len(clip) / SR + 0.22) * SR))
        speech_mask[s0:s1] = 1.0

    # Smooth sidechain ducking envelope for BGM under dialogue
    win = int(0.24 * SR)
    smooth_speech = np.convolve(speech_mask, np.ones(win, dtype=np.float32) / win, mode="same")
    duck_gain = (1.0 - 0.58 * np.clip(smooth_speech, 0.0, 1.0))[:, None]

    # STAGE 6: Background Music Tracks (bgmTracks)
    for track in spec.get("bgmTracks", []):
        kind = track["type"]
        t0 = _resolve_cue_time(track, timeline_lines)
        dur = float(track.get("durationSec", max(1.0, total_sec - t0)))
        gain = float(track.get("gain", 0.5))

        asset = _find_custom_asset(kind, track.get("file"))
        if asset:
            stem = _load_custom_stem(asset, dur)
            if stem is not None:
                place_stereo(bgm_bus, stem, t0, gain=gain)
                continue

        if kind == "music-warm-pad":
            place_stereo(bgm_bus, synth_music_warm_pad(dur, root_hz=float(track.get("rootHz", 130.81))), t0, gain)
        elif kind == "music-upbeat-pulse":
            place_stereo(bgm_bus, synth_music_upbeat_pulse(dur, bpm=float(track.get("bpm", 112.0))), t0, gain)
        elif kind == "music-melancholy-pad":
            place_stereo(bgm_bus, synth_music_melancholy_pad(dur, root_hz=float(track.get("rootHz", 110.0))), t0, gain)
        elif kind == "music-tension-drone":
            place_stereo(bgm_bus, synth_music_tension_drone(dur, root_hz=float(track.get("rootHz", 55.0))), t0, gain)

    # STAGE 7: Spot SFX & Ambient Cues (sfxCues)
    for cue in spec.get("sfxCues", []):
        kind = cue["type"]
        t0 = _resolve_cue_time(cue, timeline_lines)
        dur = float(cue.get("durationSec", max(0.3, total_sec - t0)))
        gain = float(cue.get("gain", 0.55))
        pan = float(cue.get("pan", 0.0))

        asset = _find_custom_asset(kind, cue.get("file"))
        if asset:
            stem = _load_custom_stem(asset, dur)
            if stem is not None:
                place_stereo(sfx_bus, stem, t0, gain=gain, pan=pan)
                continue

        if kind == "ambient-breeze":
            place_stereo(bgm_bus, synth_ambient_breeze(dur), t0, gain * 0.7, pan)
        elif kind == "ambient-night":
            place_stereo(bgm_bus, synth_ambient_night(dur), t0, gain * 0.7, pan)
        elif kind == "ambient-room":
            place_stereo(bgm_bus, synth_ambient_room(dur), t0, gain * 0.7, pan)
        elif kind == "sfx-whoosh":
            place_stereo(sfx_bus, synth_sfx_whoosh(float(cue.get("durationSec", 0.55))), t0, gain, pan)
        elif kind == "sfx-pop":
            place_stereo(sfx_bus, synth_sfx_pop(float(cue.get("durationSec", 0.14))), t0, gain, pan)
        elif kind == "sfx-chime":
            place_stereo(sfx_bus, synth_sfx_chime(float(cue.get("durationSec", 1.2)), freq_hz=float(cue.get("freqHz", 880.0))), t0, gain, pan)
        elif kind == "sfx-footsteps":
            place_stereo(sfx_bus, synth_sfx_footsteps(dur, step_rate=float(cue.get("stepRate", 1.9))), t0, gain, pan)
        elif kind == "sfx-heartbeat":
            place_stereo(sfx_bus, synth_sfx_heartbeat(dur, bpm=float(cue.get("bpm", 80.0))), t0, gain, pan)
        elif kind == "sfx-riser":
            place_stereo(sfx_bus, synth_sfx_riser(float(cue.get("durationSec", 2.0))), t0, gain, pan)
        elif kind == "sfx-impact":
            place_stereo(sfx_bus, synth_sfx_impact(float(cue.get("durationSec", 1.6))), t0, gain, pan)

    raw_mix = voice_bus + bgm_bus * duck_gain + sfx_bus * 0.85
    peak = float(np.max(np.abs(raw_mix))) if len(raw_mix) else 1.0
    if peak > 0.94:
        raw_mix = np.tanh(raw_mix / peak * 1.1) * 0.94

    master_rel = f"episodes/{ep_id}/master.wav"
    master_wav = PROJECT_ROOT / "public" / master_rel
    master_wav.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        pre_wav = Path(tmp) / "pre_master.wav"
        sf.write(str(pre_wav), raw_mix, SR, subtype="PCM_16")
        res = subprocess.run(
            [
                "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                "-i", str(pre_wav),
                "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
                "-ar", str(SR), "-ac", "2",
                str(master_wav),
            ],
            capture_output=True,
            text=True,
        )
        if res.returncode != 0:
            sf.write(str(master_wav), raw_mix, SR, subtype="PCM_16")

    payload = {
        "fps": fps,
        "totalDurationSec": total_sec,
        "masterAudioPath": master_rel,
        "lines": timeline_lines,
    }
    timeline_out = ep_dir / "audio_timeline.json"
    timeline_out.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    active_out = resolve_storyboard_to_active(ep_dir, payload)

    print(f"[audio] Done '{ep_id}': {total_sec:.2f}s ({len(timeline_lines)} lines)")
    print(f"  Master WAV -> {master_wav}")
    print(f"  Timeline   -> {timeline_out}")
    print(f"  Active ep  -> {active_out}")
    return payload


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python python/build_episode_audio.py <path/to/script.json> [backend]")
        sys.exit(1)
    build_episode(Path(sys.argv[1]).resolve(), backend_override=(sys.argv[2] if len(sys.argv) > 2 else None))
