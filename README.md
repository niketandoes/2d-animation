# 2D Animation Engine (Agent Skill / Plugin)

A headless, neutral, JSON-driven **2D vector puppet animation generator** designed to be used as a **Skill / Plugin** by AI coding agents (**Antigravity**, **Codex**, **Claude Code**).

No UI bloat. No hardcoded genre, color, or cultural bias. Every animation is built strictly from user-confirmed choices through a 7-stage gated workflow.

## Workflow
```text
1. Idea
   ↓
2. Parameters (length, language, aspect ratio, color palette, subtitles, voice engine)
   ↓
3. Character Generation  ──► CastSheet PNG (user approval)
   ↓
4. Scene Generation      ──► SceneSheet PNG (user approval)
   ↓
5. Story Generation      ──► Script + Storyboard + On-Device English Voiceover & Lip-Sync
   ↓
6. Background Music      ──► Mood-matched BGM (custom stems or neutral synth + auto-ducking)
   ↓
7. Spot SFX & Render     ──► Timed SFX + -14 LUFS Master + Multi-Ratio MP4 (9:16, 16:9, 1:1, 4:5)
```

## Features
- **Agent-Native Skill/Plugin:** Ships with `SKILL.md`, `AGENTS.md`, and `CLAUDE.md` so Antigravity, Codex, and Claude Code follow the exact 7-stage zero-assumption pipeline automatically.
- **Zero-Bias Parametric Design:** All colors, lighting grades, character wardrobes (`tshirt`, `shirt-button`, `jacket`, `hoodie`, `coat`, `tunic`, `dress`, `draped-wrap`, `robe`, `trousers`, `shorts`, `skirt`, `long-skirt`, `draped-bottom`), scenes (`open-road`, `cityscape`, `nature-park`, `interior-room`, `horizon-vista`, `minimal-stage`, `custom-image`), BGM, and SFX are 100% parameter-driven.
- **2-Tier Jointed SVG Puppet Rigs:** Full-body articulated rigs (`walk`, `stand`, `sit-crosslegged`, `ots-foreground`) + detailed close-up busts (`closeup-bust`) with blinking, expressions, rim light, and audio-driven lip-sync visemes.
- **Multi-Ratio Virtual Camera:** Render the same project in `9:16`, `16:9`, `1:1`, or `4:5` cleanly.
- **On-Device English Audio:**
  - `parler`: 100% local ungated `parler-tts/parler-tts-mini-v1.1` (CUDA GPU / CPU) with expressive English acting prompts.
  - `local-mms`: 100% local ungated `facebook/mms-tts-eng` (lightweight & fast).
  - `gemini` *(optional)*: `gemini-2.5-flash-preview-tts` when `GEMINI_API_KEY` is added to `.env`.
  - `edge` *(optional)*: fast English fallback.
- **Custom Audio Stems:** Drop royalty-free `.mp3`/`.wav` files into `assets/audio/bgm/` and `assets/audio/sfx/` to replace procedural fallbacks automatically.

## Setup

### Requirements
- Node.js 20+
- Python 3.12 (recommended for PyTorch CUDA wheels)
- FFmpeg on `PATH`
- *(Recommended)* NVIDIA CUDA GPU for fast on-device `parler` synthesis (CPU also supported)

### Windows Quick Setup
```powershell
.\SETUP.bat
```

### Manual / Cross-Platform Setup
```bash
python -m venv .venv
# Activate .venv, then install PyTorch (CUDA or CPU):
pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu124
pip install -r python/requirements.txt
pip install --no-deps git+https://github.com/huggingface/parler-tts.git
npm install
npx remotion browser ensure
```

### Optional Gemini TTS
Copy `.env.example` to `.env` and add `GEMINI_API_KEY=...`.

## CLI Usage (Used by Your Agent)
```bash
python python/pipeline.py check
python python/pipeline.py preview-cast episodes/<slug>
python python/pipeline.py preview-scenes episodes/<slug>
python python/pipeline.py build-audio episodes/<slug> --backend parler
python python/pipeline.py render episodes/<slug> --ratios 9x16,16x9
```
