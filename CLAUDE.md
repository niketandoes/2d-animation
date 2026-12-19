# CLAUDE.md — 2D Animation Engine Instructions

This repository is a headless, neutral, JSON-driven **2D Animation Generator** built for agent-driven workflows.

Read and strictly follow **`SKILL.md`** in the repository root for all animation tasks:
- Follow the exact 7-stage flow: `Idea -> Parameters -> Character Generation -> Scene Generation -> Story Generation -> Background Music -> Spot SFX -> Final Render`.
- **Never assume any missing detail** (length, language, aspect ratio, color palette, character clothing/appearance, scenes, music mood, SFX cues). Always ask the user first.
- Use `python/pipeline.py` for Stage 3 `preview-cast`, Stage 4 `preview-scenes`, Stages 5–7 `build-audio`, and final multi-ratio `render`.
