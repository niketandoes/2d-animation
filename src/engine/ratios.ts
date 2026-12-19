import { AspectRatioId, CameraKeyframe } from './types';

export interface RatioPreset {
  id: AspectRatioId;
  compositionSuffix: string;
  width: number;
  height: number;
  /**
   * Baseline zoom scale that maps the 2400x1400 world stage cleanly
   * to this aspect ratio so actors and horizon stay well-framed.
   */
  baseStageScale: number;
}

export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1400;

export const RATIO_PRESETS: Record<AspectRatioId, RatioPreset> = {
  '9:16': {
    id: '9:16',
    compositionSuffix: '9x16',
    width: 1080,
    height: 1920,
    baseStageScale: 1.372, // 1920 / 1400 -> fills vertical height cleanly
  },
  '16:9': {
    id: '16:9',
    compositionSuffix: '16x9',
    width: 1920,
    height: 1080,
    baseStageScale: 0.86, // reveals rich widescreen world panorama
  },
  '1:1': {
    id: '1:1',
    compositionSuffix: '1x1',
    width: 1080,
    height: 1080,
    baseStageScale: 0.82,
  },
  '4:5': {
    id: '4:5',
    compositionSuffix: '4x5',
    width: 1080,
    height: 1350,
    baseStageScale: 0.98,
  },
};

export function resolveCameraForRatio(
  base: CameraKeyframe,
  override?: Partial<CameraKeyframe>,
): CameraKeyframe {
  if (!override) return base;
  return {
    x: override.x ?? base.x,
    y: override.y ?? base.y,
    zoom: override.zoom ?? base.zoom,
    tiltDeg: override.tiltDeg ?? base.tiltDeg,
  };
}
