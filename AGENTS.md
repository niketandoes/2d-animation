# AGENTS.md — 2D Animation Engine Instructions

This repository is a headless, neutral, JSON-driven **2D Animation Generator** designed to be driven by AI agents (Antigravity, Codex, Claude Code).

## Mandatory Instructions
Always read and follow **`SKILL.md`** in the repository root before generating any animation assets.

Key non-negotiable rules:
1. **Follow the strict 7-stage pipeline:**
   `Idea -> Parameters (length, language, ratio, color, etc.) -> Character Generation -> Scene Generation -> Story Generation -> Background Music -> Spot SFX -> Final Render`
2. **Never assume anything:** Ask the user for every missing parameter or creative choice and wait for confirmation before proceeding.
3. **Visual approval gates:** Render and present `CastSheet` (`python python/pipeline.py preview-cast <dir>`) after Stage 3 and `SceneSheet` (`python python/pipeline.py preview-scenes <dir>`) after Stage 4 before generating the full animated video.
4. **Zero hardcoded bias:** Every color palette, character wardrobe, scene, music choice, and SFX placement must come directly from the user's approved choices.
5. **On-device English TTS:** Use `.venv/Scripts/python.exe` (Windows) or `.venv/bin/python` (macOS/Linux) with `python/pipeline.py`. Supported voice backends: `parler` (on-device expressive English), `local-mms` (fast on-device English), `gemini` (optional via `GEMINI_API_KEY` in `.env`), `edge` (optional English fallback).
