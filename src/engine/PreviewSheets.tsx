import React from 'react';
import { AbsoluteFill } from 'remotion';
import { EpisodeManifest } from './types';
import { PuppetActor } from './PuppetRig';
import { SceneryBackdrop } from './SceneryLibrary';
import { WORLD_HEIGHT, WORLD_WIDTH } from './ratios';

/**
 * Approval-Gate Composition 1: CastSheet
 * Automatically lays out every character in episode.characters (Full Body + Close-Up Bust + Wardrobe label)
 * so the agent can render a single PNG for user review in Stage 3 (Character Generation).
 */
export const CastSheetView: React.FC<{ episode: EpisodeManifest }> = ({ episode }) => {
  const chars = Object.values(episode.characters);
  const cols = Math.max(1, Math.min(4, chars.length));
  const cellW = Math.floor(1840 / cols);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#f8fafc',
        color: '#0f172a',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        padding: 40,
      }}
    >
      <div style={{ fontSize: 30, fontWeight: 700, marginBottom: 16 }}>
        CAST APPROVAL SHEET — {episode.title} ({chars.length} character{chars.length === 1 ? '' : 's'})
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: 20,
          flex: 1,
        }}
      >
        {chars.map((ch) => (
          <div
            key={ch.id}
            style={{
              backgroundColor: '#ffffff',
              border: '2px solid #cbd5e1',
              borderRadius: 16,
              position: 'relative',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: 18,
            }}
          >
            <div>
              <div style={{ fontSize: 24, fontWeight: 700 }}>{ch.name}</div>
              <div style={{ fontSize: 15, color: '#475569' }}>
                {ch.wardrobe.topStyle} / {ch.wardrobe.bottomStyle} / {ch.wardrobe.sleeveLength} sleeves
              </div>
            </div>
            <div style={{ position: 'relative', flex: 1, width: '100%' }}>
              {/* Full body preview */}
              <PuppetActor
                character={ch}
                placement={{
                  characterId: ch.id,
                  x: cellW * 0.28,
                  y: 660,
                  scale: 1.05,
                  pose: 'stand',
                  expression: 'neutral',
                }}
                viseme="closed"
                shotProgress={0}
              />
              {/* Close-up bust preview */}
              <PuppetActor
                character={ch}
                placement={{
                  characterId: ch.id,
                  x: cellW * 0.72,
                  y: 440,
                  scale: 0.42,
                  pose: 'closeup-bust',
                  expression: 'happy',
                }}
                viseme="closed"
                shotProgress={0}
              />
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * Approval-Gate Composition 2: SceneSheet
 * Renders all unique scenes defined in episode.scenes (or derived from episode.shots)
 * in a clean grid so the agent can render a single PNG for user review in Stage 4 (Scene Generation).
 */
export const SceneSheetView: React.FC<{ episode: EpisodeManifest }> = ({ episode }) => {
  const sceneList =
    episode.scenes && Object.keys(episode.scenes).length > 0
      ? Object.entries(episode.scenes).map(([id, sc]) => ({ id, sc }))
      : episode.shots.map((sh) => ({ id: sh.scenery.id ?? sh.id, sc: sh.scenery }));

  const unique = sceneList.slice(0, 4);
  const cols = unique.length <= 1 ? 1 : 2;
  const rows = unique.length <= 2 ? 1 : 2;
  const tileW = cols === 1 ? 1840 : 905;
  const tileH = rows === 1 ? 920 : 450;
  const scale = Math.min(tileW / WORLD_WIDTH, tileH / WORLD_HEIGHT);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#f8fafc',
        color: '#0f172a',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        padding: 40,
      }}
    >
      <div style={{ fontSize: 30, fontWeight: 700, marginBottom: 16 }}>
        SCENE APPROVAL SHEET — {episode.title} ({unique.length} scene{unique.length === 1 ? '' : 's'})
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: 20,
          flex: 1,
        }}
      >
        {unique.map(({ id, sc }) => (
          <div
            key={id}
            style={{
              position: 'relative',
              border: '2px solid #cbd5e1',
              borderRadius: 16,
              overflow: 'hidden',
              backgroundColor: sc.palette.skyTop,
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
                transform: `scale(${scale})`,
              }}
            >
              <SceneryBackdrop config={sc} durationFrames={30} />
            </div>
            <div
              style={{
                position: 'absolute',
                left: 14,
                top: 14,
                backgroundColor: 'rgba(15, 23, 42, 0.78)',
                color: '#f8fafc',
                padding: '6px 14px',
                borderRadius: 8,
                fontSize: 18,
                fontWeight: 600,
              }}
            >
              {sc.name ?? id} ({sc.preset})
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
