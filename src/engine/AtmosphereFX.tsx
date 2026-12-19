import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { ColorGradeConfig, LightBeamConfig, ParticleConfig } from './types';

function seeded(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export const LightBeamsOverlay: React.FC<{ config: LightBeamConfig }> = ({ config }) => {
  const frame = useCurrentFrame();
  const count = config.rayCount ?? 5;
  const pulse = 0.86 + 0.14 * Math.sin(frame * 0.045);

  return (
    <svg
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        mixBlendMode: 'screen',
        opacity: config.opacity * pulse,
      }}
    >
      <defs>
        <linearGradient id="beamGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={config.color} stopOpacity="0.55" />
          <stop offset="65%" stopColor={config.color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={config.color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {Array.from({ length: count }).map((_, idx) => {
        const ox = config.originX * 10;
        const oy = config.originY * 10;
        const spread = -360 + idx * (720 / Math.max(1, count - 1));
        const sway = Math.sin(frame * 0.025 + idx * 1.3) * 28;
        const widthAtBottom = 75 + (idx % 3) * 35;
        const x1 = ox + spread - widthAtBottom / 2 + sway;
        const x2 = ox + spread + widthAtBottom / 2 + sway;
        return (
          <polygon
            key={idx}
            points={`${ox},${oy} ${x1},1060 ${x2},1060`}
            fill="url(#beamGrad)"
            opacity={0.55 + 0.45 * Math.sin(frame * 0.03 + idx * 2.1)}
          />
        );
      })}
    </svg>
  );
};

export const ParticleOverlay: React.FC<{ config: ParticleConfig; inkColor?: string }> = ({
  config,
  inkColor = '#1e1e24',
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const baseOpacity = config.opacity ?? 0.8;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    >
      {Array.from({ length: config.count }).map((_, i) => {
        const sx = seeded(i, 1);
        const sy = seeded(i, 2);
        const speed = 0.6 + seeded(i, 3) * 1.1;
        const size = 0.65 + seeded(i, 4) * 0.9;
        const phase = seeded(i, 5) * Math.PI * 2;
        const col = i % 2 === 0 ? config.color : config.secondaryColor ?? config.color;

        if (config.type === 'leaves') {
          const y = ((sy * height + frame * 2.2 * speed) % (height + 120)) - 60;
          const x =
            ((sx * width + Math.sin(frame * 0.045 * speed + phase) * 55 + frame * 0.5) %
              (width + 120)) -
            60;
          const rot = frame * 2.4 * speed + phase * 57;
          return (
            <g
              key={i}
              transform={`translate(${x}, ${y}) rotate(${rot}) scale(${size})`}
              opacity={baseOpacity}
            >
              <path
                d="M -12 0 Q 0 -9 12 0 Q 0 9 -12 0 Z"
                fill={col}
                stroke={inkColor}
                strokeWidth="1.5"
              />
            </g>
          );
        }

        if (config.type === 'dust' || config.type === 'sparks' || config.type === 'snow') {
          const dir = config.type === 'sparks' ? -1 : 1;
          const vel = config.type === 'snow' ? 1.8 : 0.9;
          const y =
            ((sy * height + dir * frame * vel * speed + height * 10) % (height + 40)) - 20;
          const x = sx * width + Math.sin(frame * 0.03 + phase) * 28;
          const flicker =
            config.type === 'snow'
              ? 0.85
              : 0.35 + 0.65 * Math.abs(Math.sin(frame * 0.06 + phase));
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={(config.type === 'snow' ? 4 : 2.6) * size}
              fill={col}
              opacity={baseOpacity * flicker}
            />
          );
        }

        if (config.type === 'stars') {
          const x = sx * width;
          const y = sy * height * 0.55;
          const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(frame * 0.05 + phase));
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={1.7 * size}
              fill={col}
              opacity={baseOpacity * twinkle}
            />
          );
        }

        // rain
        const y = ((sy * height + frame * 26 * speed) % (height + 80)) - 40;
        const x = ((sx * width - frame * 4 * speed + width * 10) % (width + 80)) - 40;
        return (
          <line
            key={i}
            x1={x}
            y1={y}
            x2={x - 7}
            y2={y + 28 * size}
            stroke={col}
            strokeWidth="1.8"
            opacity={baseOpacity * 0.55}
          />
        );
      })}
    </svg>
  );
};

export const PointLightOverlay: React.FC<{
  x: number;
  y: number;
  radius: number;
  color: string;
  intensity: number;
}> = ({ x, y, radius, color, intensity }) => {
  const frame = useCurrentFrame();
  const flicker =
    0.94 + 0.04 * Math.sin(frame * 0.42) + 0.02 * Math.cos(frame * 0.93);

  return (
    <div
      style={{
        position: 'absolute',
        left: x - radius,
        top: y - radius,
        width: radius * 2,
        height: radius * 2,
        borderRadius: '50%',
        background: `radial-gradient(circle, ${color} 0%, rgba(255,255,255,0) 70%)`,
        opacity: intensity * flicker,
        mixBlendMode: 'screen',
        pointerEvents: 'none',
      }}
    />
  );
};

export const ColorGradeOverlay: React.FC<{
  grade?: ColorGradeConfig;
  flashAtProgress?: number;
  durationFrames: number;
}> = ({ grade, flashAtProgress, durationFrames }) => {
  const frame = useCurrentFrame();
  const progress = frame / Math.max(1, durationFrames);

  const filters: string[] = [];
  if (grade?.sepia) filters.push(`sepia(${grade.sepia})`);
  if (grade?.contrast !== undefined && grade.contrast !== 1) filters.push(`contrast(${grade.contrast})`);
  if (grade?.brightness !== undefined && grade.brightness !== 1) filters.push(`brightness(${grade.brightness})`);
  if (grade?.saturate !== undefined && grade.saturate !== 1) filters.push(`saturate(${grade.saturate})`);
  const cssFilter = filters.join(' ');

  const vignetteOpacity = grade?.vignetteOpacity ?? 0.22;

  let flashAlpha = 0;
  if (flashAtProgress !== undefined) {
    const dist = Math.abs(progress - flashAtProgress);
    flashAlpha = interpolate(dist, [0, 0.045], [0.85, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  }

  return (
    <>
      {cssFilter && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backdropFilter: cssFilter,
            WebkitBackdropFilter: cssFilter,
            pointerEvents: 'none',
          }}
        />
      )}
      {grade?.tintColor && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: grade.tintColor,
            pointerEvents: 'none',
          }}
        />
      )}
      {vignetteOpacity > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 48%, rgba(0,0,0,${vignetteOpacity}) 100%)`,
            pointerEvents: 'none',
          }}
        />
      )}
      {flashAlpha > 0.01 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: `rgba(255, 255, 255, ${flashAlpha})`,
            pointerEvents: 'none',
          }}
        />
      )}
    </>
  );
};
