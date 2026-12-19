import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { AspectRatioId, CameraKeyframe } from './types';
import { RATIO_PRESETS, WORLD_HEIGHT, WORLD_WIDTH, resolveCameraForRatio } from './ratios';

interface StageCameraProps {
  ratio: AspectRatioId;
  durationFrames: number;
  cameraStart: CameraKeyframe;
  cameraEnd: CameraKeyframe;
  ratioOverrides?: {
    cameraStart?: Partial<CameraKeyframe>;
    cameraEnd?: Partial<CameraKeyframe>;
  };
  shake?: number;
  children: React.ReactNode;
}

/**
 * Virtual 2.5D Camera:
 * Maps world coordinates (2400 x 1400) smoothly into any aspect ratio
 * (9:16, 16:9, 1:1, 4:5) with smooth cubic easing, zoom, pan, tilt, and optional tremor.
 */
export const StageCamera: React.FC<StageCameraProps> = ({
  ratio,
  durationFrames,
  cameraStart,
  cameraEnd,
  ratioOverrides,
  shake = 0,
  children,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const preset = RATIO_PRESETS[ratio];

  const start = resolveCameraForRatio(cameraStart, ratioOverrides?.cameraStart);
  const end = resolveCameraForRatio(cameraEnd, ratioOverrides?.cameraEnd);

  const t = interpolate(frame, [0, Math.max(1, durationFrames - 1)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.sin),
  });

  const camX = interpolate(t, [0, 1], [start.x, end.x]);
  const camY = interpolate(t, [0, 1], [start.y, end.y]);
  const camZoom = interpolate(t, [0, 1], [start.zoom, end.zoom]);
  const tilt = interpolate(t, [0, 1], [start.tiltDeg ?? 0, end.tiltDeg ?? 0]);

  // Deterministic organic camera micro-shake
  const shakeX =
    shake > 0 ? (Math.sin(frame * 1.7) * 0.6 + Math.cos(frame * 3.1) * 0.4) * shake * 10 : 0;
  const shakeY =
    shake > 0 ? (Math.cos(frame * 2.1) * 0.6 + Math.sin(frame * 3.7) * 0.4) * shake * 8 : 0;

  const totalScale = preset.baseStageScale * camZoom;
  const translateX = width / 2 - camX * totalScale + shakeX;
  const translateY = height / 2 - camY * totalScale + shakeY;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: WORLD_WIDTH,
          height: WORLD_HEIGHT,
          transformOrigin: '0 0',
          transform: `translate(${translateX}px, ${translateY}px) scale(${totalScale}) rotate(${tilt}deg)`,
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </div>
  );
};
