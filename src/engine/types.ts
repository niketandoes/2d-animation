export type AspectRatioId = '9:16' | '16:9' | '1:1' | '4:5';

export type Viseme = 'closed' | 'narrow' | 'open' | 'wide' | 'o';

export type HairStyle =
  | 'short'
  | 'long'
  | 'bob'
  | 'curly'
  | 'ponytail'
  | 'bald'
  | 'thin-wisps';

export type FacialHair =
  | 'none'
  | 'stubble'
  | 'mustache'
  | 'short-beard'
  | 'long-beard';

export type TopStyle =
  | 'tshirt'
  | 'shirt-button'
  | 'jacket'
  | 'hoodie'
  | 'coat'
  | 'tunic'
  | 'dress'
  | 'draped-wrap'
  | 'robe';

export type BottomStyle =
  | 'trousers'
  | 'shorts'
  | 'skirt'
  | 'long-skirt'
  | 'draped-bottom';

export type SleeveLength = 'long' | 'half' | 'sleeveless';

export type HatStyle = 'none' | 'cap' | 'beanie' | 'brim';

export type ActorPose =
  | 'stand'
  | 'walk'
  | 'sit-crosslegged'
  | 'closeup-bust'
  | 'ots-foreground';

export type Expression =
  | 'neutral'
  | 'happy'
  | 'worried'
  | 'serious'
  | 'surprised'
  | 'intense';

export type PropType = 'none' | 'staff' | 'lamp' | 'book' | 'device';

export type ScenePreset =
  | 'minimal-stage'
  | 'open-road'
  | 'cityscape'
  | 'nature-park'
  | 'interior-room'
  | 'horizon-vista'
  | 'custom-image';

/**
 * Explicit user-defined color palette (zero hardcoded genre/cultural defaults).
 * Every visual color in a scene or episode is supplied by the project parameters.
 */
export interface ColorPalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  groundTop: string;
  groundBottom: string;
  structureColor: string;
  structureAccent: string;
  foliagePrimary: string;
  foliageSecondary: string;
  celestialColor: string;
  fogColor?: string;
  inkColor: string;
  subtitleBg?: string;
  subtitleText?: string;
}

export interface ColorGradeConfig {
  tintColor?: string; // e.g., 'rgba(255,255,255,0)'
  vignetteOpacity?: number; // 0..1
  sepia?: number; // 0..1
  contrast?: number; // 1 = neutral
  brightness?: number; // 1 = neutral
  saturate?: number; // 1 = neutral
}

export interface WardrobeConfig {
  topStyle: TopStyle;
  bottomStyle: BottomStyle;
  sleeveLength: SleeveLength;
  topColor: string;
  topSecondaryColor?: string;
  bottomColor: string;
  trimColor?: string;
  footwearColor?: string;
  scarfColor?: string;
  scarfPattern?: 'solid' | 'striped' | 'plaid';
  necklace?: boolean;
  glasses?: boolean;
  hat?: HatStyle;
  hatColor?: string;
}

export interface CharacterAppearance {
  id: string;
  name: string;
  roleDescription?: string;
  skin: string;
  skinShadow: string;
  hairColor: string;
  hairStyle: HairStyle;
  facialHair?: FacialHair;
  wardrobe: WardrobeConfig;
  eyeColor?: string;
  inkColor?: string;
  bodyScale?: number;
}

export interface ActorPlacement {
  characterId: string;
  x: number; // world coordinates (0..2400)
  y: number; // world coordinates (0..1400)
  endX?: number;
  endY?: number;
  scale?: number;
  flipX?: boolean;
  pose: ActorPose;
  expression?: Expression;
  expressionEnd?: Expression;
  prop?: PropType;
  sweatLevel?: number;
  rimLightColor?: string;
  layer?: 'midground' | 'foreground-blur';
  blurPx?: number;
  speakingLineId?: string;
  walkSpeed?: number;
  gestureIntensity?: number;
}

export interface CameraKeyframe {
  x: number;
  y: number;
  zoom: number;
  tiltDeg?: number;
}

export interface ParticleConfig {
  type: 'leaves' | 'dust' | 'stars' | 'rain' | 'snow' | 'sparks';
  count: number;
  color: string;
  secondaryColor?: string;
  opacity?: number;
}

export interface LightBeamConfig {
  originX: number; // 0..100 %
  originY: number; // 0..100 %
  color: string;
  opacity: number;
  rayCount?: number;
}

export interface SceneryConfig {
  id?: string;
  name?: string;
  preset: ScenePreset;
  palette: ColorPalette;
  customImagePath?: string; // relative to public/ when preset='custom-image'
  bgBlurPx?: number;
  parallaxFactor?: number;
  showForegroundFoliage?: boolean;
  fogOpacity?: number;
  showCelestial?: boolean;
  celestialPosition?: { x: number; y: number; scale?: number; craters?: boolean };
  showClouds?: boolean;
}

export interface TitleCardConfig {
  title: string;
  subtitle?: string;
  accentColor?: string;
}

export interface ShotSpec {
  id: string;
  durationSec: number;
  scenery: SceneryConfig;
  grade?: ColorGradeConfig;
  cameraStart: CameraKeyframe;
  cameraEnd: CameraKeyframe;
  ratioCameraOverrides?: Partial<
    Record<
      AspectRatioId,
      {
        cameraStart?: Partial<CameraKeyframe>;
        cameraEnd?: Partial<CameraKeyframe>;
      }
    >
  >;
  cameraShake?: number;
  actors: ActorPlacement[];
  lightBeams?: LightBeamConfig;
  particles?: ParticleConfig;
  pointLight?: { x: number; y: number; radius: number; color: string; intensity: number };
  flashAtProgress?: number;
  transitionIn?: 'cut' | 'fade';
  titleCard?: TitleCardConfig;
}

export interface AudioLineTimeline {
  id: string;
  speaker: string;
  language: string;
  text: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  visemes: Viseme[];
}

export interface AudioTimeline {
  fps: number;
  totalDurationSec: number;
  masterAudioPath: string;
  lines: AudioLineTimeline[];
}

export interface EpisodeManifest {
  id: string;
  title: string;
  fps: number;
  palette: ColorPalette;
  characters: Record<string, CharacterAppearance>;
  scenes?: Record<string, SceneryConfig>;
  shots: ShotSpec[];
  audioTimeline?: AudioTimeline;
  showSubtitles?: boolean;
}
