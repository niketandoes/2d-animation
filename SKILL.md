---
name: 2d-animation
description: Headless, unbiased 2D cutout vector animation generator for AI coding agents (Antigravity, Codex, Claude Code). Guides users through a strict 7-stage zero-assumption workflow (idea -> parameters -> character generation -> scene generation -> story generation -> background music -> spot SFX -> final render) with on-device English TTS, lip-sync, and multi-ratio rendering (9:16, 16:9, 1:1, 4:5).
---

# 2D Animation Generator — Agent Skill & Workflow

You are operating a **headless, neutral, JSON-driven 2D puppet animation engine** (Remotion + React/SVG + Python + FFmpeg) with **on-device English TTS** (`parler` or `local-mms`) and optional `gemini` TTS (when `GEMINI_API_KEY` is provided in `.env`).

## MANDATORY RULE: NEVER ASSUME ANYTHING
- **Do NOT invent or silently default creative or technical choices.**
- Before executing any stage, check every required field for that stage. If **anything** is missing, vague, or unspecified, **STOP and ask the user clear, concise questions**, then wait for their explicit answers.
- Never impose a default color palette, genre, cultural motif, clothing style, aspect ratio, duration, camera mood, music style, or SFX choice unless the user explicitly approved it.
- Present visual approval checkpoints at **Stage 3 (`CastSheet`)** and **Stage 4 (`SceneSheet`)** before animating the full story.

---

## Strict 7-Stage Production Flow

Follow these 7 stages **in exact order**. Never skip ahead or silently fill gaps.

### Stage 1 — Idea Capture
Ask for and confirm:
1. Core idea / premise (what happens or what is being explained)
2. Genre / tone (e.g., comedy, drama, educational, sci-fi, slice-of-life, mystery, documentary)
3. Target audience and ending type (punchline, moral, cliffhanger, call-to-action, open ending)

### Stage 2 — Parameters Lock (`episodes/<slug>/parameters.json`)
Explicitly ask for **every** missing parameter (never assume):
1. **Length:** Exact target duration (e.g., 30s, 60s, 3 minutes)
2. **Language:** Confirm language (built-in on-device TTS is **English**; if the user wants another language, ask whether they will supply a `GEMINI_API_KEY` for Gemini TTS or provide their own voiceover WAV files)
3. **Aspect Ratio(s):** `9:16` (`1080×1920`), `16:9` (`1920×1080`), `1:1` (`1080×1080`), `4:5` (`1080×1350`), or multiple
4. **Color Palette:** Ask the user for their desired colors/visual mood (sky/background, ground, structures, foliage/accents, ink/outline color, light/dark contrast, subtitle styling). Save all explicit hex values into `palette`—never fall back to a hardcoded theme.
5. **Voice Engine:** `parler` (on-device GPU expressive English, ungated), `local-mms` (fast lightweight on-device English), `gemini` (requires `GEMINI_API_KEY` in `.env`), or `edge`
6. **Subtitles:** On or off?
7. **Frame Rate:** `30` or `24` fps?

Save confirmed parameters to `episodes/<slug>/parameters.json`.

### Stage 3 — Character Generation (`characters` + Visual Cast Sheet Approval)
Ask for every missing detail for **each** character:
1. Number of characters, names, and story roles
2. Proportions/age (`bodyScale`), skin tone, hair style/color, facial hair, eye color
3. **Clothing / Wardrobe** (humans must be properly dressed according to the user's brief):
   - `topStyle`: `tshirt`, `shirt-button`, `jacket`, `hoodie`, `coat`, `tunic`, `dress`, `draped-wrap`, `robe`
   - `bottomStyle`: `trousers`, `shorts`, `skirt`, `long-skirt`, `draped-bottom`
   - `sleeveLength`: `long`, `half`, `sleeveless`
   - Exact clothing colors, trim color, footwear color, and accessories (`glasses`, `hat`, `scarfColor`/`scarfPattern`, `necklace`)
4. Voice role (`narrator`, `male`, `female`, `elder`, `child`) and acting direction (`stylePrompt`)

Write the characters into `episodes/<slug>/storyboard.json`, then run:
```bash
python python/pipeline.py preview-cast episodes/<slug>
```
Inspect and show `out/<slug>/cast_sheet.png` to the user. **Wait for explicit user approval or revisions before moving to Stage 4.**

### Stage 4 — Scene Generation (`scenes` + Visual Scene Sheet Approval)
Ask for every missing detail for **each** location/scene:
1. Location type (`open-road`, `cityscape`, `nature-park`, `interior-room`, `horizon-vista`, `minimal-stage`, or a custom image/SVG asset placed in `public/episodes/<slug>/`)
2. Time of day, lighting, celestial elements, clouds, fog/mist, particles (`leaves`, `dust`, `stars`, `rain`, `snow`, `sparks`), and any per-scene palette shifts
3. Any custom props or landmarks required by the story

Write `scenes` into `episodes/<slug>/storyboard.json`, then run:
```bash
python python/pipeline.py preview-scenes episodes/<slug>
```
Inspect and show `out/<slug>/scene_sheet.png` to the user. **Wait for explicit user approval or revisions before moving to Stage 5.**

### Stage 5 — Story Generation (Script, Shot Choreography, Voiceover & Lip-Sync)
1. Draft the complete dialogue/narration script and shot-by-shot visual beat list matching the locked length, characters, and scenes.
2. **Present the full script + shot list to the user for approval** (ask if any line, pacing, camera angle, pose, or expression should change).
3. Save `episodes/<slug>/script.json` (lines only first) and complete `shots` in `episodes/<slug>/storyboard.json` (using `syncToLine` so shot lengths auto-fit spoken lines cleanly).
4. Generate voiceover & frame-accurate lip-sync visemes:
```bash
python python/pipeline.py build-audio episodes/<slug> --backend <parler|local-mms|gemini|edge>
```

### Stage 6 — Adding Appropriate Background Music (BGM)
Ask the user (never assume):
1. Do they want background music? If yes, what mood/energy per act?
2. Do they want to supply custom royalty-free audio files in `assets/audio/bgm/` or use built-in neutral pads (`music-warm-pad`, `music-upbeat-pulse`, `music-melancholy-pad`, `music-tension-drone`)?

Add approved `bgmTracks` into `episodes/<slug>/script.json` (with automatic smooth sidechain ducking under speech).

### Stage 7 — Adding Appropriate Spot SFX at Required Spaces & Final Render
1. Review the shot timeline and propose exact spot SFX placements tied to specific moments (`atLineStart`, `atLineEnd`, or `startSec`): e.g., transitions (`sfx-whoosh`), footsteps (`sfx-footsteps`), reveals/highlights (`sfx-chime`, `sfx-pop`), ambience (`ambient-breeze`, `ambient-night`, `ambient-room`), suspense (`sfx-heartbeat`, `sfx-riser`, `sfx-impact`), or custom files in `assets/audio/sfx/`.
2. **Confirm the SFX cue list with the user**, add `sfxCues` to `episodes/<slug>/script.json`, and rebuild the mastered `-14 LUFS` stereo mix:
```bash
python python/pipeline.py build-audio episodes/<slug> --backend <chosen_backend>
```
3. Render all approved aspect ratios:
```bash
python python/pipeline.py render episodes/<slug> --ratios <comma_separated_ratios>
```
4. Extract representative keyframes with `ffmpeg`, visually inspect them for framing, clothing, contrast, and subtitle legibility, and deliver the final MP4 paths to the user.

---

## Quick Reference — CLI Commands
```bash
# Check local GPU, Python TTS, and runtime readiness
python python/pipeline.py check

# Stage 3: Render Cast Approval Sheet PNG
python python/pipeline.py preview-cast episodes/<slug>

# Stage 4: Render Scene Approval Sheet PNG
python python/pipeline.py preview-scenes episodes/<slug>

# Stages 5-7: Build voices, lip-sync, BGM, SFX, and -14 LUFS master WAV
python python/pipeline.py build-audio episodes/<slug> --backend parler

# Final Render (supports 9x16, 16x9, 1x1, 4x5)
python python/pipeline.py render episodes/<slug> --ratios 9x16,16x9
```
