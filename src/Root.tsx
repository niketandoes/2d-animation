import React from 'react';
import { Composition } from 'remotion';
import { StoryRenderer } from './engine/StoryRenderer';
import { CastSheetView, SceneSheetView } from './engine/PreviewSheets';
import { RATIO_PRESETS } from './engine/ratios';
import { AspectRatioId, EpisodeManifest } from './engine/types';
import activeEpisodeData from './active_episode.json';

const activeEpisode = activeEpisodeData as unknown as EpisodeManifest;

function getDurationInFrames(ep: EpisodeManifest): number {
  const totalSec = ep.shots.reduce((sum, s) => sum + s.durationSec, 0);
  return Math.max(30, Math.round(totalSec * (ep.fps || 30)));
}

const ALL_RATIOS: AspectRatioId[] = ['9:16', '16:9', '1:1', '4:5'];

export const RemotionRoot: React.FC = () => {
  const durationInFrames = getDurationInFrames(activeEpisode);
  const fps = activeEpisode.fps || 30;

  return (
    <>
      {/* Multi-ratio Story Compositions */}
      {ALL_RATIOS.map((ratioId) => {
        const preset = RATIO_PRESETS[ratioId];
        return (
          <Composition
            key={`Story-${ratioId}`}
            id={`Story-${preset.compositionSuffix}`}
            component={StoryRenderer}
            durationInFrames={durationInFrames}
            fps={fps}
            width={preset.width}
            height={preset.height}
            defaultProps={{
              episode: activeEpisode,
              ratio: ratioId,
            }}
          />
        );
      })}

      {/* Stage 3 & Stage 4 Visual Approval Gate Compositions */}
      <Composition
        id="CastSheet"
        component={CastSheetView}
        durationInFrames={1}
        fps={fps}
        width={1920}
        height={1080}
        defaultProps={{ episode: activeEpisode }}
      />
      <Composition
        id="SceneSheet"
        component={SceneSheetView}
        durationInFrames={1}
        fps={fps}
        width={1920}
        height={1080}
        defaultProps={{ episode: activeEpisode }}
      />
    </>
  );
};
