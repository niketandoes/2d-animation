import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  AspectRatioId,
  AudioLineTimeline,
  EpisodeManifest,
  ShotSpec,
  Viseme,
} from './types';
import { StageCamera } from './StageCamera';
import { ForegroundBokehFoliage, SceneryBackdrop } from './SceneryLibrary';
import { PuppetActor } from './PuppetRig';
import {
  ColorGradeOverlay,
  LightBeamsOverlay,
  ParticleOverlay,
  PointLightOverlay,
} from './AtmosphereFX';

function getActiveViseme(
  globalFrame: number,
  fps: number,
  speakingLineId: string | undefined,
  lines: AudioLineTimeline[] | undefined,
): Viseme {
  if (!speakingLineId || !lines) return 'closed';
  const line = lines.find((l) => l.id === speakingLineId);
  if (!line) return 'closed';

  const nowSec = globalFrame / fps;
  if (nowSec < line.startSec || nowSec > line.endSec) return 'closed';

  const localFrame = Math.floor((nowSec - line.startSec) * fps);
  return line.visemes[Math.max(0, Math.min(line.visemes.length - 1, localFrame))] ?? 'closed';
}

const ShotView: React.FC<{
  shot: ShotSpec;
  shotStartFrame: number;
  durationFrames: number;
  ratio: AspectRatioId;
  episode: EpisodeManifest;
}> = ({ shot, shotStartFrame, durationFrames, ratio, episode }) => {
  const localFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const globalFrame = shotStartFrame + localFrame;
  const progress = Math.min(1, Math.max(0, localFrame / Math.max(1, durationFrames - 1)));

  const fadeInAlpha =
    shot.transitionIn === 'fade'
      ? interpolate(localFrame, [0, 14], [0, 1], { extrapolateRight: 'clamp' })
      : 1;

  const midgroundActors = shot.actors.filter((a) => a.layer !== 'foreground-blur');
  const foregroundActors = shot.actors.filter((a) => a.layer === 'foreground-blur');
  const pal = shot.scenery.palette ?? episode.palette;

  return (
    <AbsoluteFill style={{ opacity: fadeInAlpha, backgroundColor: pal.skyTop }}>
      <StageCamera
        ratio={ratio}
        durationFrames={durationFrames}
        cameraStart={shot.cameraStart}
        cameraEnd={shot.cameraEnd}
        ratioOverrides={shot.ratioCameraOverrides?.[ratio]}
        shake={shot.cameraShake}
      >
        {/* 1. Background Scenery Plane */}
        <SceneryBackdrop config={{ ...shot.scenery, palette: pal }} durationFrames={durationFrames} />

        {/* 2. Midground Actors */}
        {midgroundActors.map((actor, idx) => {
          const char = episode.characters[actor.characterId];
          if (!char) return null;
          const viseme = getActiveViseme(
            globalFrame,
            fps,
            actor.speakingLineId,
            episode.audioTimeline?.lines,
          );
          return (
            <PuppetActor
              key={`${actor.characterId}-${idx}`}
              character={{ ...char, inkColor: char.inkColor ?? pal.inkColor }}
              placement={actor}
              viseme={viseme}
              shotProgress={progress}
            />
          );
        })}

        {/* 3. Optional World-Space Point Light */}
        {shot.pointLight && <PointLightOverlay {...shot.pointLight} />}

        {/* 4. Blurred Foreground Silhouette Actors */}
        {foregroundActors.map((actor, idx) => {
          const char = episode.characters[actor.characterId];
          if (!char) return null;
          return (
            <PuppetActor
              key={`fg-${actor.characterId}-${idx}`}
              character={{ ...char, inkColor: char.inkColor ?? pal.inkColor }}
              placement={actor}
              viseme="closed"
              shotProgress={progress}
            />
          );
        })}

        {/* 5. Optional Foreground Foliage Bokeh */}
        {shot.scenery.showForegroundFoliage && (
          <ForegroundBokehFoliage
            color={pal.foliageSecondary}
            speed={shot.scenery.parallaxFactor ? 1.2 : 0.15}
          />
        )}
      </StageCamera>

      {/* 6. Screen-Space Atmospheric Overlays */}
      {shot.lightBeams && <LightBeamsOverlay config={shot.lightBeams} />}
      {shot.particles && <ParticleOverlay config={shot.particles} inkColor={pal.inkColor} />}
      <ColorGradeOverlay
        grade={shot.grade}
        flashAtProgress={shot.flashAtProgress}
        durationFrames={durationFrames}
      />

      {/* 7. Optional Title Card */}
      {shot.titleCard && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            flexDirection: 'column',
            gap: 20,
            padding: 60,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontFamily: 'Georgia, "Times New Roman", serif',
              fontSize: ratio === '9:16' ? 74 : 84,
              letterSpacing: '0.24em',
              color: shot.titleCard.accentColor ?? pal.subtitleText ?? '#ffffff',
              textTransform: 'uppercase',
              textShadow: '0 6px 32px rgba(0,0,0,0.75)',
              opacity: interpolate(localFrame, [6, 24], [0, 1], { extrapolateRight: 'clamp' }),
              transform: `scale(${interpolate(localFrame, [0, durationFrames], [0.96, 1.04])})`,
            }}
          >
            {shot.titleCard.title}
          </div>
          {shot.titleCard.subtitle && (
            <div
              style={{
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: ratio === '9:16' ? 28 : 30,
                letterSpacing: '0.14em',
                color: shot.titleCard.accentColor ?? pal.subtitleText ?? '#e2e8f0',
                opacity: interpolate(localFrame, [14, 32], [0, 0.88], { extrapolateRight: 'clamp' }),
              }}
            >
              {shot.titleCard.subtitle}
            </div>
          )}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

export const StoryRenderer: React.FC<{
  episode: EpisodeManifest;
  ratio: AspectRatioId;
}> = ({ episode, ratio }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  let cursor = 0;
  const scheduledShots = episode.shots.map((shot) => {
    const startFrame = cursor;
    const durationFrames = Math.max(1, Math.round(shot.durationSec * fps));
    cursor += durationFrames;
    return { shot, startFrame, durationFrames };
  });

  const nowSec = frame / fps;
  const activeLine = episode.showSubtitles
    ? episode.audioTimeline?.lines.find((l) => nowSec >= l.startSec && nowSec <= l.endSec)
    : undefined;

  return (
    <AbsoluteFill style={{ backgroundColor: episode.palette.skyTop }}>
      {scheduledShots.map(({ shot, startFrame, durationFrames }) => (
        <Sequence key={shot.id} from={startFrame} durationInFrames={durationFrames}>
          <ShotView
            shot={shot}
            shotStartFrame={startFrame}
            durationFrames={durationFrames}
            ratio={ratio}
            episode={episode}
          />
        </Sequence>
      ))}

      {episode.audioTimeline?.masterAudioPath && (
        <Audio src={staticFile(episode.audioTimeline.masterAudioPath)} />
      )}

      {activeLine && (
        <div
          style={{
            position: 'absolute',
            left: '6%',
            right: '6%',
            bottom: ratio === '9:16' ? '8%' : '6%',
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              backgroundColor: episode.palette.subtitleBg ?? 'rgba(15, 23, 42, 0.72)',
              color: episode.palette.subtitleText ?? '#f8fafc',
              padding: '14px 28px',
              borderRadius: 14,
              fontFamily: 'system-ui, -apple-system, sans-serif',
              fontSize: ratio === '9:16' ? 38 : 34,
              fontWeight: 600,
              lineHeight: 1.35,
              textAlign: 'center',
              maxWidth: '92%',
            }}
          >
            {activeLine.text}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
