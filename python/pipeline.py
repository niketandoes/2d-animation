"""
Agent CLI Orchestrator for 2D Animation Engine
Provides clean, deterministic commands for Antigravity, Codex, and Claude Code across all 7 stages:
  python python/pipeline.py check
  python python/pipeline.py sync <episode_dir>
  python python/pipeline.py preview-cast <episode_dir>
  python python/pipeline.py preview-scenes <episode_dir>
  python python/pipeline.py build-audio <episode_dir> [--backend parler|local-mms|gemini|edge]
  python python/pipeline.py render <episode_dir> --ratios 9x16,16x9
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

from build_episode_audio import build_episode, resolve_storyboard_to_active
from config import PROJECT_ROOT, get_runtime_status, load_settings


def _run(cmd: list[str]) -> None:
    use_shell = os.name == "nt" and cmd[0] in ("npx", "npm")
    res = subprocess.run(cmd, cwd=str(PROJECT_ROOT), shell=use_shell)
    if res.returncode != 0:
        sys.exit(res.returncode)


def cmd_check(_args: argparse.Namespace) -> None:
    print(json.dumps({"settings": load_settings(), "runtime": get_runtime_status()}, indent=2))


def cmd_sync(args: argparse.Namespace) -> None:
    ep_dir = Path(args.episode_dir).resolve()
    out = resolve_storyboard_to_active(ep_dir)
    print(f"Synced active episode -> {out}")


def cmd_preview_cast(args: argparse.Namespace) -> None:
    ep_dir = Path(args.episode_dir).resolve()
    resolve_storyboard_to_active(ep_dir)
    out_png = PROJECT_ROOT / "out" / ep_dir.name / "cast_sheet.png"
    out_png.parent.mkdir(parents=True, exist_ok=True)
    _run(["npx", "remotion", "still", "src/index.ts", "CastSheet", str(out_png), "--frame=0"])
    print(f"Cast approval sheet -> {out_png}")


def cmd_preview_scenes(args: argparse.Namespace) -> None:
    ep_dir = Path(args.episode_dir).resolve()
    resolve_storyboard_to_active(ep_dir)
    out_png = PROJECT_ROOT / "out" / ep_dir.name / "scene_sheet.png"
    out_png.parent.mkdir(parents=True, exist_ok=True)
    _run(["npx", "remotion", "still", "src/index.ts", "SceneSheet", str(out_png), "--frame=0"])
    print(f"Scene approval sheet -> {out_png}")


def cmd_build_audio(args: argparse.Namespace) -> None:
    ep_dir = Path(args.episode_dir).resolve()
    build_episode(ep_dir / "script.json", backend_override=args.backend)


def cmd_render(args: argparse.Namespace) -> None:
    ep_dir = Path(args.episode_dir).resolve()
    resolve_storyboard_to_active(ep_dir)
    settings = load_settings()
    conc = str(int(args.concurrency or settings.get("renderConcurrency", 6)))
    ratios = [r.strip() for r in args.ratios.split(",") if r.strip()]
    out_dir = PROJECT_ROOT / "out" / ep_dir.name
    out_dir.mkdir(parents=True, exist_ok=True)

    for r in ratios:
        if r not in ("9x16", "16x9", "1x1", "4x5"):
            raise ValueError(f"Unsupported ratio '{r}'. Use: 9x16, 16x9, 1x1, 4x5")
        out_mp4 = out_dir / f"{ep_dir.name}-{r}.mp4"
        _run([
            "npx", "remotion", "render", "src/index.ts", f"Story-{r}",
            str(out_mp4), "--codec=h264", f"--concurrency={conc}",
        ])
        print(f"Rendered -> {out_mp4}")


def main() -> None:
    parser = argparse.ArgumentParser(description="2D Animation Engine CLI Orchestrator")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("check", help="Check local GPU, TTS, and settings status")

    p_sync = sub.add_parser("sync", help="Sync storyboard.json to src/active_episode.json")
    p_sync.add_argument("episode_dir")

    p_cast = sub.add_parser("preview-cast", help="Render CastSheet PNG for Stage 3 user approval")
    p_cast.add_argument("episode_dir")

    p_sc = sub.add_parser("preview-scenes", help="Render SceneSheet PNG for Stage 4 user approval")
    p_sc.add_argument("episode_dir")

    p_aud = sub.add_parser("build-audio", help="Generate on-device English voices, lip-sync, BGM, and SFX")
    p_aud.add_argument("episode_dir")
    p_aud.add_argument("--backend", choices=["parler", "local-mms", "gemini", "edge"], default=None)

    p_ren = sub.add_parser("render", help="Render final MP4 video(s) in selected aspect ratio(s)")
    p_ren.add_argument("episode_dir")
    p_ren.add_argument("--ratios", default="16x9", help="Comma-separated: 9x16,16x9,1x1,4x5")
    p_ren.add_argument("--concurrency", type=int, default=None)

    args = parser.parse_args()
    {
        "check": cmd_check,
        "sync": cmd_sync,
        "preview-cast": cmd_preview_cast,
        "preview-scenes": cmd_preview_scenes,
        "build-audio": cmd_build_audio,
        "render": cmd_render,
    }[args.command](args)


if __name__ == "__main__":
    main()
