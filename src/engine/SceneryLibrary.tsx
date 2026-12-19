import React from 'react';
import { Img, staticFile, useCurrentFrame } from 'remotion';
import { ColorPalette, SceneryConfig } from './types';
import { WORLD_HEIGHT, WORLD_WIDTH } from './ratios';

interface SceneryProps {
  config: SceneryConfig;
  durationFrames: number;
}

/**
 * 100% Parametric, Unbiased Scenery System
 * Every single color comes from config.palette (supplied by the user's chosen parameters).
 * Supports generic architectural/environmental presets AND custom image/SVG backdrops.
 */
export const SceneryBackdrop: React.FC<SceneryProps> = ({ config }) => {
  const frame = useCurrentFrame();
  const p: ColorPalette = config.palette;
  const ink = p.inkColor;
  const parallaxShift = (config.parallaxFactor ?? 0) * frame * 1.4;
  const gradUid = config.id ?? config.preset;

  if (config.preset === 'custom-image' && config.customImagePath) {
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          filter: config.bgBlurPx ? `blur(${config.bgBlurPx}px)` : undefined,
        }}
      >
        <Img
          src={staticFile(config.customImagePath)}
          style={{ width: WORLD_WIDTH, height: WORLD_HEIGHT, objectFit: 'cover' }}
        />
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        filter: config.bgBlurPx ? `blur(${config.bgBlurPx}px)` : undefined,
        transform: config.bgBlurPx ? 'scale(1.04)' : undefined,
      }}
    >
      <svg
        width={WORLD_WIDTH}
        height={WORLD_HEIGHT}
        viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
        style={{ display: 'block' }}
      >
        <defs>
          <linearGradient id={`sky-${gradUid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.skyTop} />
            <stop offset="58%" stopColor={p.skyMid} />
            <stop offset="100%" stopColor={p.skyBottom} />
          </linearGradient>
          <linearGradient id={`ground-${gradUid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.groundTop} />
            <stop offset="100%" stopColor={p.groundBottom} />
          </linearGradient>
          <linearGradient id={`fog-${gradUid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.fogColor ?? p.skyBottom} stopOpacity="0" />
            <stop offset="50%" stopColor={p.fogColor ?? p.skyBottom} stopOpacity="0.48" />
            <stop offset="100%" stopColor={p.fogColor ?? p.skyBottom} stopOpacity="0.08" />
          </linearGradient>
        </defs>

        {/* SKY GRADIENT */}
        <rect x="0" y="0" width={WORLD_WIDTH} height={WORLD_HEIGHT} fill={`url(#sky-${gradUid})`} />

        {/* OPTIONAL CELESTIAL BODY (Sun / Moon / Planet — palette-driven) */}
        {config.showCelestial && (
          <g
            transform={`translate(${config.celestialPosition?.x ?? 1320}, ${config.celestialPosition?.y ?? 255}) scale(${config.celestialPosition?.scale ?? 1})`}
          >
            <circle cx="0" cy="0" r="170" fill={p.celestialColor} opacity="0.12" />
            <circle cx="0" cy="0" r="115" fill={p.celestialColor} opacity="0.22" />
            <circle cx="0" cy="0" r="72" fill={p.celestialColor} />
            {config.celestialPosition?.craters && (
              <g opacity="0.25" fill={p.skyTop}>
                <circle cx="-20" cy="-14" r="13" />
                <circle cx="22" cy="16" r="9" />
                <circle cx="8" cy="-24" r="6" />
              </g>
            )}
          </g>
        )}

        {/* OPTIONAL CLOUDS */}
        {config.showClouds && (
          <g opacity="0.32" transform={`translate(${-parallaxShift * 0.15}, 0)`}>
            <ellipse cx="620" cy="240" rx="180" ry="26" fill={p.celestialColor} />
            <ellipse cx="760" cy="265" rx="130" ry="20" fill={p.celestialColor} />
            <ellipse cx="1760" cy="210" rx="210" ry="24" fill={p.celestialColor} />
          </g>
        )}

        {/* PRESET: MINIMAL STAGE (clean gradient + optional subtle horizon) */}
        {config.preset === 'minimal-stage' && (
          <g>
            <rect x="0" y="960" width={WORLD_WIDTH} height={WORLD_HEIGHT - 960} fill={`url(#ground-${gradUid})`} opacity="0.45" />
          </g>
        )}

        {/* PRESET: OPEN ROAD (generic hills, foliage, road — 100% palette-driven) */}
        {config.preset === 'open-road' && (
          <g>
            <g transform={`translate(${-parallaxShift * 0.25}, 0)`}>
              <path
                d="M -200 940 Q 320 710 820 940 Q 1340 680 1900 940 Q 2250 760 2700 940 L 2700 1000 L -200 1000 Z"
                fill={p.foliageSecondary}
                opacity="0.55"
              />
            </g>
            <g transform={`translate(${-parallaxShift * 0.45}, 0)`}>
              {[220, 560, 920, 1280, 1640, 2000, 2320].map((tx, idx) => (
                <g key={idx} transform={`translate(${tx}, 745)`}>
                  <rect x="-15" y="15" width="30" height="185" fill={p.structureAccent} stroke={ink} strokeWidth="3" />
                  <circle cx="0" cy="-35" r="102" fill={idx % 2 === 0 ? p.foliagePrimary : p.foliageSecondary} stroke={ink} strokeWidth="3" />
                  <circle cx="-72" cy="12" r="68" fill={p.foliageSecondary} stroke={ink} strokeWidth="2.8" />
                  <circle cx="72" cy="10" r="70" fill={p.foliagePrimary} stroke={ink} strokeWidth="2.8" />
                </g>
              ))}
            </g>
            <rect x="0" y="925" width={WORLD_WIDTH} height={WORLD_HEIGHT - 925} fill={`url(#ground-${gradUid})`} />
            <line x1="0" y1="925" x2={WORLD_WIDTH} y2="925" stroke={ink} strokeWidth="3" opacity="0.45" />
            <rect x="0" y="980" width={WORLD_WIDTH} height="145" fill={p.structureColor} opacity="0.45" />
            <g transform={`translate(${-(parallaxShift * 1.1) % 300}, 0)`} opacity="0.35">
              {Array.from({ length: 12 }).map((_, i) => (
                <rect key={i} x={i * 260} y="1048" width="120" height="10" rx="5" fill={p.celestialColor} />
              ))}
            </g>
          </g>
        )}

        {/* PRESET: CITYSCAPE (generic layered modern skyline + street — 100% palette-driven) */}
        {config.preset === 'cityscape' && (
          <g>
            <g transform={`translate(${-parallaxShift * 0.25}, 0)`} opacity="0.65">
              {[120, 340, 580, 840, 1120, 1410, 1710, 1980, 2240].map((bx, i) => {
                const h = 340 + ((i * 97) % 260);
                return (
                  <rect
                    key={i}
                    x={bx - 85}
                    y={930 - h}
                    width="170"
                    height={h}
                    fill={p.structureAccent}
                    stroke={ink}
                    strokeWidth="3"
                  />
                );
              })}
            </g>
            <g transform={`translate(${-parallaxShift * 0.5}, 0)`}>
              {[240, 620, 1020, 1460, 1880, 2260].map((bx, i) => {
                const h = 280 + ((i * 73) % 210);
                return (
                  <g key={i} transform={`translate(${bx}, ${930 - h})`}>
                    <rect x="-110" y="0" width="220" height={h} fill={p.structureColor} stroke={ink} strokeWidth="3.5" />
                    {Array.from({ length: 3 }).map((_, row) =>
                      [-62, 0, 62].map((wx, col) => (
                        <rect
                          key={`${row}-${col}`}
                          x={wx - 20}
                          y={38 + row * 68}
                          width="40"
                          height="42"
                          rx="3"
                          fill={p.celestialColor}
                          opacity={(i + row + col) % 3 === 0 ? 0.8 : 0.25}
                          stroke={ink}
                          strokeWidth="2.2"
                        />
                      )),
                    )}
                  </g>
                );
              })}
            </g>
            <rect x="0" y="930" width={WORLD_WIDTH} height={WORLD_HEIGHT - 930} fill={`url(#ground-${gradUid})`} />
            <line x1="0" y1="930" x2={WORLD_WIDTH} y2="930" stroke={ink} strokeWidth="3.5" />
            <g transform={`translate(${-(parallaxShift * 1.1) % 320}, 0)`} opacity="0.45">
              {Array.from({ length: 11 }).map((_, i) => (
                <rect key={i} x={i * 320} y="1095" width="140" height="12" rx="4" fill={p.celestialColor} />
              ))}
            </g>
          </g>
        )}

        {/* PRESET: NATURE PARK (rolling hills, large focal tree canopy, pathway) */}
        {config.preset === 'nature-park' && (
          <g>
            <path
              d="M 0 940 Q 600 780 1200 920 Q 1800 790 2400 940 L 2400 1000 L 0 1000 Z"
              fill={p.foliageSecondary}
              opacity="0.6"
            />
            <rect x="0" y="935" width={WORLD_WIDTH} height={WORLD_HEIGHT - 935} fill={`url(#ground-${gradUid})`} />
            <g transform="translate(1200, 965)">
              <ellipse cx="0" cy="24" rx="420" ry="50" fill={ink} opacity="0.18" />
              <path
                d="M -185 20 Q -160 -150 -175 -370 L 175 -370 Q 160 -150 190 20 Q 0 36 -185 20 Z"
                fill={p.structureAccent}
                stroke={ink}
                strokeWidth="4"
              />
              <ellipse cx="-290" cy="-460" rx="220" ry="135" fill={p.foliageSecondary} stroke={ink} strokeWidth="3.5" />
              <ellipse cx="290" cy="-450" rx="225" ry="135" fill={p.foliageSecondary} stroke={ink} strokeWidth="3.5" />
              <ellipse cx="0" cy="-535" rx="340" ry="175" fill={p.foliagePrimary} stroke={ink} strokeWidth="3.5" />
              <ellipse cx="-155" cy="-440" rx="200" ry="112" fill={p.foliagePrimary} stroke={ink} strokeWidth="3" />
              <ellipse cx="160" cy="-435" rx="205" ry="115" fill={p.foliagePrimary} stroke={ink} strokeWidth="3" />
            </g>
          </g>
        )}

        {/* PRESET: INTERIOR ROOM (clean modern/universal room — palette-driven) */}
        {config.preset === 'interior-room' && (
          <g>
            <rect x="0" y="0" width={WORLD_WIDTH} height="960" fill={p.structureColor} />
            <rect x="0" y="960" width={WORLD_WIDTH} height={WORLD_HEIGHT - 960} fill={`url(#ground-${gradUid})`} />
            <line x1="0" y1="960" x2={WORLD_WIDTH} y2="960" stroke={ink} strokeWidth="3.5" opacity="0.55" />

            {/* Clean Window looking out onto sky palette */}
            <g transform="translate(760, 520)">
              <rect x="-150" y="-120" width="300" height="240" rx="6" fill={`url(#sky-${gradUid})`} stroke={ink} strokeWidth="5" />
              <line x1="0" y1="-120" x2="0" y2="120" stroke={ink} strokeWidth="4" />
              <line x1="-150" y1="0" x2="150" y2="0" stroke={ink} strokeWidth="4" />
            </g>

            {/* Doorway */}
            <g transform="translate(1580, 960)">
              <rect x="-125" y="-440" width="250" height="440" rx="8" fill={p.structureAccent} stroke={ink} strokeWidth="4.5" />
              <circle cx="88" cy="-210" r="11" fill={p.celestialColor} stroke={ink} strokeWidth="2.5" />
            </g>

            {/* Minimal Wall Shelf */}
            <g transform="translate(1150, 440)">
              <rect x="-160" y="0" width="320" height="18" rx="4" fill={p.structureAccent} stroke={ink} strokeWidth="3.2" />
              <rect x="-110" y="-62" width="36" height="62" rx="3" fill={p.foliagePrimary} stroke={ink} strokeWidth="2.6" />
              <rect x="-70" y="-50" width="28" height="50" rx="3" fill={p.celestialColor} stroke={ink} strokeWidth="2.6" />
              <rect x="55" y="-44" width="60" height="44" rx="4" fill={p.foliageSecondary} stroke={ink} strokeWidth="2.6" />
            </g>
          </g>
        )}

        {/* PRESET: HORIZON VISTA (perspective path + silhouetted flanks — great for sci-fi, mystery, travel) */}
        {config.preset === 'horizon-vista' && (
          <g>
            {[120, 380, 660, 940, 1460, 1740, 2020, 2280].map((fx, i) => (
              <g key={i} transform={`translate(${fx}, 890)`}>
                <rect x="-22" y="-310" width="44" height="420" fill={p.structureAccent} stroke={ink} strokeWidth="3" />
                <circle cx="0" cy="-340" r="148" fill={p.foliageSecondary} stroke={ink} strokeWidth="3" />
              </g>
            ))}
            <rect x="0" y="920" width={WORLD_WIDTH} height={WORLD_HEIGHT - 920} fill={`url(#ground-${gradUid})`} />
            <polygon
              points="1080,920 1320,920 1650,1400 750,1400"
              fill={p.structureColor}
              opacity="0.72"
            />
          </g>
        )}

        {/* DRIFTING FOG / MIST */}
        {(config.fogOpacity ?? 0) > 0 && (
          <g opacity={config.fogOpacity}>
            <rect
              x={-200 + Math.sin(frame * 0.015) * 90}
              y="845"
              width={WORLD_WIDTH + 400}
              height="240"
              fill={`url(#fog-${gradUid})`}
            />
            <rect
              x={-150 - Math.cos(frame * 0.012) * 110}
              y="960"
              width={WORLD_WIDTH + 400}
              height="260"
              fill={`url(#fog-${gradUid})`}
              opacity="0.7"
            />
          </g>
        )}
      </svg>
    </div>
  );
};

export const ForegroundBokehFoliage: React.FC<{ color: string; speed?: number }> = ({
  color,
  speed = 1,
}) => {
  const frame = useCurrentFrame();
  const offset = (frame * 11 * speed) % 520;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: -20,
        height: 290,
        pointerEvents: 'none',
        filter: 'blur(7px)',
        opacity: 0.78,
      }}
    >
      <svg width={WORLD_WIDTH} height="290" viewBox={`0 0 ${WORLD_WIDTH} 290`} style={{ display: 'block' }}>
        {Array.from({ length: 7 }).map((_, i) => {
          const x = i * 440 - offset + 120;
          return (
            <g key={i} transform={`translate(${x}, 280)`}>
              <path d="M 0 0 Q -18 -95 -36 -165" stroke={color} strokeWidth="18" strokeLinecap="round" fill="none" />
              <path d="M 28 0 Q 24 -120 38 -205" stroke={color} strokeWidth="20" strokeLinecap="round" fill="none" />
              <path d="M 56 0 Q 74 -85 95 -148" stroke={color} strokeWidth="16" strokeLinecap="round" fill="none" />
            </g>
          );
        })}
      </svg>
    </div>
  );
};
