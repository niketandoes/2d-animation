import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import {
  ActorPlacement,
  CharacterAppearance,
  Expression,
  Viseme,
  WardrobeConfig,
} from './types';

interface PuppetProps {
  character: CharacterAppearance;
  placement: ActorPlacement;
  viseme: Viseme;
  shotProgress: number;
}

const DEFAULT_INK = '#1e1e24';

function computeBlinkAmount(frame: number, seedOffset: number): number {
  const period = 105;
  const local = (frame + seedOffset) % period;
  if (local >= 0 && local <= 3) return local / 3;
  if (local > 3 && local <= 7) return 1 - (local - 3) / 4;
  return 0;
}

const MouthViseme: React.FC<{
  viseme: Viseme;
  expression: Expression;
  ink: string;
  detailed?: boolean;
}> = ({ viseme, expression, ink, detailed = false }) => {
  const s = detailed ? 1.35 : 0.85;

  if (expression === 'intense' && viseme === 'closed') {
    return (
      <g transform={`scale(${s})`}>
        <path d="M -22 -2 Q 0 14 22 -2 Q 0 7 -22 -2 Z" fill="#f2f0ec" stroke={ink} strokeWidth="2.4" />
      </g>
    );
  }

  switch (viseme) {
    case 'closed': {
      const curve =
        expression === 'happy' ? 8 : expression === 'worried' || expression === 'surprised' ? -5 : 1;
      return (
        <path
          transform={`scale(${s})`}
          d={`M -14 0 Q 0 ${curve} 14 0`}
          fill="none"
          stroke={ink}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      );
    }
    case 'narrow':
      return (
        <ellipse transform={`scale(${s})`} cx="0" cy="1" rx="12" ry="4.2" fill="#4a2020" stroke={ink} strokeWidth="2.2" />
      );
    case 'o':
      return (
        <ellipse transform={`scale(${s})`} cx="0" cy="2" rx="8.5" ry="9.5" fill="#431a1a" stroke={ink} strokeWidth="2.3" />
      );
    case 'open':
      return (
        <g transform={`scale(${s})`}>
          <path d="M -13 -3 Q 0 -5 13 -3 Q 11 10 0 10 Q -11 10 -13 -3 Z" fill="#471d1d" stroke={ink} strokeWidth="2.2" />
          <path d="M -9 -2 L 9 -2 L 8 1.2 L -8 1.2 Z" fill="#f7f5f2" />
        </g>
      );
    case 'wide':
      return (
        <g transform={`scale(${s})`}>
          <path d="M -17 -4 Q 0 -6 17 -4 Q 15 13 0 14 Q -15 13 -17 -4 Z" fill="#471d1d" stroke={ink} strokeWidth="2.2" />
          <path d="M -12 -3 L 12 -3 L 11 1.5 L -11 1.5 Z" fill="#f7f5f2" />
          <ellipse cx="0" cy="9" rx="7" ry="3.5" fill="#9c4848" />
        </g>
      );
  }
};

const CloseUpClothing: React.FC<{
  wardrobe: WardrobeConfig;
  skinShadow: string;
  ink: string;
}> = ({ wardrobe, skinShadow, ink }) => {
  const sec = wardrobe.topSecondaryColor ?? '#e5e7eb';
  const trim = wardrobe.trimColor ?? '#cbd5e1';

  return (
    <g>
      <path
        d="M -255 365 L -222 132 Q -170 70 -65 60 L 65 60 Q 170 70 222 132 L 255 365 Z"
        fill={wardrobe.topStyle === 'draped-wrap' ? sec : wardrobe.topColor}
        stroke={ink}
        strokeWidth="5"
      />
      <path d="M -185 110 Q -168 205 -178 355" fill="none" stroke={ink} strokeWidth="3.2" opacity="0.4" />
      <path d="M 185 110 Q 168 205 178 355" fill="none" stroke={ink} strokeWidth="3.2" opacity="0.4" />
      <path d="M -52 58 Q 0 118 52 58 Z" fill={skinShadow} stroke={ink} strokeWidth="3.6" />
      <rect x="-46" y="-20" width="92" height="100" rx="28" fill={skinShadow} stroke={ink} strokeWidth="4.5" />

      {wardrobe.topStyle === 'shirt-button' && (
        <g>
          <polygon points="-58,56 -12,112 -74,104" fill={wardrobe.topColor} stroke={ink} strokeWidth="4" strokeLinejoin="round" />
          <polygon points="58,56 12,112 74,104" fill={wardrobe.topColor} stroke={ink} strokeWidth="4" strokeLinejoin="round" />
          <rect x="-13" y="106" width="26" height="255" fill={wardrobe.topColor} stroke={ink} strokeWidth="3" />
          {[148, 212, 276].map((by, i) => (
            <circle key={i} cx="0" cy={by} r="6.5" fill={trim} stroke={ink} strokeWidth="2.4" />
          ))}
          <path d="M 74 166 L 146 166 L 146 226 Q 110 242 74 226 Z" fill={wardrobe.topColor} stroke={ink} strokeWidth="3.2" />
        </g>
      )}

      {wardrobe.topStyle === 'tunic' && (
        <g>
          <path d="M -52 58 Q 0 82 52 58 L 56 84 Q 0 108 -56 84 Z" fill={wardrobe.topColor} stroke={ink} strokeWidth="4" />
          <rect x="-16" y="88" width="32" height="150" rx="6" fill={sec} opacity="0.28" stroke={ink} strokeWidth="3" />
          {[122, 164, 206].map((by, i) => (
            <circle key={i} cx="0" cy={by} r="6" fill={trim} stroke={ink} strokeWidth="2.4" />
          ))}
        </g>
      )}

      {wardrobe.topStyle === 'draped-wrap' && (
        <g>
          <path d="M -66 64 Q 0 132 66 64" fill="none" stroke={trim} strokeWidth="7" />
          <path d="M -185 95 L -72 64 L 245 365 L 40 365 Z" fill={wardrobe.topColor} stroke={ink} strokeWidth="4.5" />
          <path d="M -86 68 L 235 365 L 204 365 L -114 76 Z" fill={trim} stroke={ink} strokeWidth="2.5" />
          <line x1="-132" y1="84" x2="145" y2="365" stroke={ink} strokeWidth="2.2" opacity="0.35" />
        </g>
      )}

      {wardrobe.topStyle === 'robe' && (
        <g>
          <path d="M -190 92 Q -95 140 0 148 Q 95 140 190 92 L 230 365 L -230 365 Z" fill={wardrobe.topColor} stroke={ink} strokeWidth="4.5" />
          <path d="M -140 76 L -90 365" stroke={trim} strokeWidth="10" opacity="0.7" />
          <path d="M 140 76 L 90 365" stroke={trim} strokeWidth="10" opacity="0.7" />
        </g>
      )}

      {(wardrobe.topStyle === 'jacket' || wardrobe.topStyle === 'coat') && (
        <g>
          <polygon points="-58,64 58,64 42,365 -42,365" fill={sec} stroke={ink} strokeWidth="3.5" />
          <polygon points="-64,62 -118,162 -40,248 -52,64" fill={wardrobe.topColor} stroke={ink} strokeWidth="4" strokeLinejoin="round" />
          <polygon points="64,62 118,162 40,248 52,64" fill={wardrobe.topColor} stroke={ink} strokeWidth="4" strokeLinejoin="round" />
        </g>
      )}

      {wardrobe.topStyle === 'hoodie' && (
        <g>
          <path d="M -105 68 Q 0 132 105 68 Q 85 152 0 156 Q -85 152 -105 68 Z" fill={sec} stroke={ink} strokeWidth="4" />
          <line x1="-26" y1="138" x2="-30" y2="235" stroke={trim} strokeWidth="5" strokeLinecap="round" />
          <line x1="26" y1="138" x2="30" y2="235" stroke={trim} strokeWidth="5" strokeLinecap="round" />
        </g>
      )}

      {wardrobe.topStyle === 'dress' && (
        <g>
          <path d="M -64 62 Q 0 128 64 62" fill="none" stroke={trim} strokeWidth="9" strokeLinecap="round" />
          <circle cx="0" cy="116" r="10" fill={trim} stroke={ink} strokeWidth="2.5" />
        </g>
      )}

      {wardrobe.scarfColor && (
        <g>
          <path d="M -102 68 L -116 362 L -46 362 L -44 74 Z" fill={wardrobe.scarfColor} stroke={ink} strokeWidth="4" />
          <path d="M 102 68 L 116 362 L 46 362 L 44 74 Z" fill={wardrobe.scarfColor} stroke={ink} strokeWidth="4" />
          {wardrobe.scarfPattern === 'plaid' && (
            <g opacity="0.55" stroke="#ffffff" strokeWidth="3">
              <line x1="-82" y1="74" x2="-90" y2="358" />
              <line x1="82" y1="74" x2="90" y2="358" />
              {[135, 200, 265, 325].map((sy, idx) => (
                <g key={idx}>
                  <line x1="-108" y1={sy} x2="-46" y2={sy} />
                  <line x1="46" y1={sy} x2="108" y2={sy} />
                </g>
              ))}
            </g>
          )}
          {wardrobe.scarfPattern === 'striped' && (
            <g opacity="0.45" stroke="#ffffff" strokeWidth="3">
              <line x1="-80" y1="74" x2="-86" y2="356" />
              <line x1="80" y1="74" x2="86" y2="356" />
            </g>
          )}
        </g>
      )}

      {wardrobe.necklace && (
        <g>
          {[-56, -40, -24, -8, 8, 24, 40, 56].map((bx, i) => (
            <circle key={i} cx={bx} cy={138 - Math.abs(bx) * 0.72} r="9" fill={trim} stroke={ink} strokeWidth="2.6" />
          ))}
        </g>
      )}
    </g>
  );
};

const CloseUpBustSVG: React.FC<{
  character: CharacterAppearance;
  expression: Expression;
  viseme: Viseme;
  sweatLevel: number;
  rimLightColor?: string;
  frame: number;
  blink: number;
}> = ({ character, expression, viseme, sweatLevel, rimLightColor, frame, blink }) => {
  const ink = character.inkColor ?? DEFAULT_INK;
  const wardrobe = character.wardrobe;
  const breathY = Math.sin(frame * 0.06) * 3.5;
  const headMicroTilt = Math.sin(frame * 0.035) * 1.1;

  const browLift =
    expression === 'surprised' ? -12 : expression === 'worried' ? -6 : expression === 'serious' ? 7 : expression === 'intense' ? 4 : 0;
  const browTilt =
    expression === 'worried' ? -10 : expression === 'serious' || expression === 'intense' ? 12 : 0;
  const pupilScale = expression === 'surprised' ? 0.8 : expression === 'intense' ? 0.78 : 1.0;

  return (
    <svg width="700" height="820" viewBox="-350 -460 700 820" style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id={`skinGrad-${character.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={character.skin} />
          <stop offset="100%" stopColor={character.skinShadow} />
        </linearGradient>
        {rimLightColor && (
          <radialGradient id={`rim-${character.id}`} cx="50%" cy="78%" r="65%">
            <stop offset="0%" stopColor={rimLightColor} stopOpacity="0.45" />
            <stop offset="65%" stopColor={rimLightColor} stopOpacity="0.1" />
            <stop offset="100%" stopColor={rimLightColor} stopOpacity="0" />
          </radialGradient>
        )}
      </defs>

      <g transform={`translate(0, ${breathY}) rotate(${headMicroTilt})`}>
        {(character.hairStyle === 'long' || character.hairStyle === 'bob') && (
          <path
            d={
              character.hairStyle === 'long'
                ? 'M -168 -180 Q -235 20 -225 350 L 225 350 Q 235 20 168 -180 Z'
                : 'M -168 -180 Q -215 -10 -172 75 L 172 75 Q 215 -10 168 -180 Z'
            }
            fill={character.hairColor}
            stroke={ink}
            strokeWidth="5"
          />
        )}

        <CloseUpClothing wardrobe={wardrobe} skinShadow={character.skinShadow} ink={ink} />

        <ellipse cx="-142" cy="-145" rx="22" ry="42" fill={character.skinShadow} stroke={ink} strokeWidth="4.5" />
        <ellipse cx="142" cy="-145" rx="22" ry="42" fill={character.skinShadow} stroke={ink} strokeWidth="4.5" />

        <path
          d="M -140 -195 Q -142 -340 0 -345 Q 142 -340 140 -195 Q 138 -32 0 12 Q -138 -32 -140 -195 Z"
          fill={`url(#skinGrad-${character.id})`}
          stroke={ink}
          strokeWidth="5"
        />

        {rimLightColor && (
          <path
            d="M -138 -195 Q -140 -336 0 -341 Q 140 -336 138 -195 Q 136 -34 0 10 Q -136 -34 -138 -195 Z"
            fill={`url(#rim-${character.id})`}
          />
        )}

        {/* Hair Front */}
        {character.hairStyle === 'short' && (
          <path
            d="M -142 -210 Q -148 -355 0 -358 Q 148 -355 142 -210 L 118 -255 L 65 -235 L 0 -258 L -65 -235 L -118 -255 Z"
            fill={character.hairColor}
            stroke={ink}
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
        )}
        {(character.hairStyle === 'long' || character.hairStyle === 'bob' || character.hairStyle === 'ponytail') && (
          <path
            d="M -145 -200 Q -145 -352 0 -352 Q 145 -352 145 -200 L 116 -265 Q 0 -305 -116 -265 Z"
            fill={character.hairColor}
            stroke={ink}
            strokeWidth="4.5"
          />
        )}
        {character.hairStyle === 'curly' && (
          <g fill={character.hairColor} stroke={ink} strokeWidth="4">
            {[-115, -62, 0, 62, 115].map((cx, i) => (
              <circle key={i} cx={cx} cy={-305 - (i % 2) * 18} r="54" />
            ))}
          </g>
        )}
        {character.hairStyle === 'thin-wisps' && (
          <g>
            {[-38, -18, 0, 18, 38].map((hx, idx) => (
              <path key={idx} d={`M ${hx} -340 Q ${hx + 10} -372 ${hx + 22} -382`} stroke={character.hairColor} strokeWidth="5" strokeLinecap="round" fill="none" />
            ))}
          </g>
        )}

        {/* Optional Hat */}
        {wardrobe.hat && wardrobe.hat !== 'none' && (
          <g>
            {wardrobe.hat === 'beanie' && (
              <path d="M -148 -235 Q -140 -395 0 -398 Q 140 -395 148 -235 Z" fill={wardrobe.hatColor ?? wardrobe.topColor} stroke={ink} strokeWidth="4.5" />
            )}
            {wardrobe.hat === 'cap' && (
              <g>
                <path d="M -146 -245 Q -135 -380 0 -385 Q 135 -380 146 -245 Z" fill={wardrobe.hatColor ?? wardrobe.topColor} stroke={ink} strokeWidth="4.5" />
                <path d="M -150 -248 Q 0 -220 190 -242 Q 155 -272 -150 -248 Z" fill={wardrobe.hatColor ?? wardrobe.topColor} stroke={ink} strokeWidth="4" />
              </g>
            )}
            {wardrobe.hat === 'brim' && (
              <g>
                <ellipse cx="0" cy="-255" rx="210" ry="30" fill={wardrobe.hatColor ?? wardrobe.topColor} stroke={ink} strokeWidth="4.5" />
                <path d="M -120 -258 L -95 -375 Q 0 -390 95 -375 L 120 -258 Z" fill={wardrobe.hatColor ?? wardrobe.topColor} stroke={ink} strokeWidth="4.5" />
              </g>
            )}
          </g>
        )}

        {/* Eyes */}
        {[-58, 58].map((ex, idx) => {
          const isLeft = idx === 0;
          const lidScaleY = 1 - blink * 0.94;
          return (
            <g key={idx} transform={`translate(${ex}, -165)`}>
              <g transform={`scale(1, ${lidScaleY})`}>
                <path d="M -36 0 Q 0 -28 36 0 Q 0 24 -36 0 Z" fill="#faf9f7" stroke={ink} strokeWidth="4" />
                <circle cx="0" cy="0" r={15 * pupilScale} fill={character.eyeColor ?? '#334155'} />
                <circle cx="0" cy="0" r={7.5 * pupilScale} fill="#0c0c0f" />
                <circle cx="-5" cy="-5" r="3.5" fill="#ffffff" opacity="0.9" />
              </g>
              <path
                d="M -38 -32 Q 0 -46 38 -32"
                fill="none"
                stroke={character.hairColor}
                strokeWidth="10"
                strokeLinecap="round"
                transform={`translate(0, ${browLift}) rotate(${isLeft ? browTilt : -browTilt})`}
              />
            </g>
          );
        })}

        {wardrobe.glasses && (
          <g transform="translate(0, -165)" fill="rgba(220,240,255,0.14)" stroke={ink} strokeWidth="4.5">
            <rect x="-102" y="-30" width="84" height="56" rx="14" />
            <rect x="18" y="-30" width="84" height="56" rx="14" />
            <line x1="-18" y1="-4" x2="18" y2="-4" />
            <line x1="-102" y1="-6" x2="-138" y2="-10" />
            <line x1="102" y1="-6" x2="138" y2="-10" />
          </g>
        )}

        <path d="M -4 -148 L -10 -92 Q 0 -80 14 -92" fill="none" stroke={ink} strokeWidth="3.8" strokeLinecap="round" />

        {character.facialHair === 'long-beard' && (
          <path d="M -112 -98 Q -120 75 0 215 Q 120 75 112 -98 Q 55 -55 0 -62 Q -55 -55 -112 -98 Z" fill={character.hairColor} stroke={ink} strokeWidth="4.5" />
        )}
        {character.facialHair === 'short-beard' && (
          <path d="M -115 -88 Q -105 18 0 42 Q 105 18 115 -88 Q 52 -46 0 -52 Q -52 -46 -115 -88 Z" fill={character.hairColor} stroke={ink} strokeWidth="4" />
        )}
        {(character.facialHair === 'mustache' || character.facialHair === 'long-beard' || character.facialHair === 'short-beard') && (
          <path d="M -60 -52 Q -25 -80 0 -66 Q 25 -80 60 -52 Q 25 -56 0 -52 Q -25 -56 -60 -52 Z" fill={character.hairColor} stroke={ink} strokeWidth="3.5" />
        )}

        <g transform="translate(0, -48)">
          <MouthViseme viseme={viseme} expression={expression} ink={ink} detailed />
        </g>

        {sweatLevel > 0.05 &&
          [
            { x: -86, y0: -222, delay: 0 },
            { x: -30, y0: -234, delay: 0.28 },
            { x: 42, y0: -228, delay: 0.55 },
            { x: 88, y0: -216, delay: 0.15 },
          ].map((drop, i) => {
            const p = ((frame * 0.014 + drop.delay) % 1) * sweatLevel;
            const dy = p * 52;
            const sc = interpolate(p, [0, 0.25, 1], [0.2, 1, 0.9], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <g key={i} transform={`translate(${drop.x}, ${drop.y0 + dy}) scale(${sc})`} opacity={0.85 * sweatLevel}>
                <path d="M 0 -11 Q 8 2 0 10 Q -8 2 0 -11 Z" fill="#dff4ff" stroke={ink} strokeWidth="1.8" />
              </g>
            );
          })}
      </g>
    </svg>
  );
};

export const PuppetActor: React.FC<PuppetProps> = ({
  character,
  placement,
  viseme,
  shotProgress,
}) => {
  const frame = useCurrentFrame();
  const ink = character.inkColor ?? DEFAULT_INK;
  const wardrobe = character.wardrobe;
  const sec = wardrobe.topSecondaryColor ?? '#e5e7eb';
  const trim = wardrobe.trimColor ?? '#cbd5e1';
  const shoe = wardrobe.footwearColor ?? '#27272a';

  const worldX = placement.endX !== undefined ? interpolate(shotProgress, [0, 1], [placement.x, placement.endX]) : placement.x;
  const worldY = placement.endY !== undefined ? interpolate(shotProgress, [0, 1], [placement.y, placement.endY]) : placement.y;
  const activeExpression: Expression =
    placement.expressionEnd && shotProgress > 0.58 ? placement.expressionEnd : placement.expression ?? 'neutral';

  const scale = (placement.scale ?? 1) * (character.bodyScale ?? 1);
  const flip = placement.flipX ? -1 : 1;
  const blink = computeBlinkAmount(frame, character.id.length * 29);

  if (placement.pose === 'closeup-bust') {
    return (
      <div
        style={{
          position: 'absolute',
          left: worldX,
          top: worldY,
          transform: `translate(-50%, -50%) scale(${scale * flip}, ${scale})`,
          filter: placement.blurPx ? `blur(${placement.blurPx}px)` : undefined,
          pointerEvents: 'none',
        }}
      >
        <CloseUpBustSVG
          character={character}
          expression={activeExpression}
          viseme={viseme}
          sweatLevel={placement.sweatLevel ?? 0}
          rimLightColor={placement.rimLightColor}
          frame={frame}
          blink={blink}
        />
      </div>
    );
  }

  if (placement.pose === 'ots-foreground') {
    const swayY = Math.sin(frame * 0.05) * 4;
    return (
      <div
        style={{
          position: 'absolute',
          left: worldX,
          top: worldY + swayY,
          transform: `translate(-50%, -50%) scale(${scale * flip}, ${scale})`,
          filter: `blur(${placement.blurPx ?? 10}px)`,
          pointerEvents: 'none',
        }}
      >
        <svg width="520" height="580" viewBox="-260 -290 520 580">
          <path d="M -250 290 L -215 95 Q -150 25 0 25 Q 150 25 215 95 L 250 290 Z" fill={wardrobe.topColor} stroke={ink} strokeWidth="5" />
          {wardrobe.scarfColor && (
            <path d="M -115 35 Q 0 70 115 35 L 130 110 Q 0 140 -130 110 Z" fill={wardrobe.scarfColor} stroke={ink} strokeWidth="4" />
          )}
          <circle cx="0" cy="-78" r="102" fill={character.skinShadow} stroke={ink} strokeWidth="5" />
          <path d="M -102 -80 Q -104 -185 0 -185 Q 104 -185 102 -80 Q 65 -115 0 -115 Q -65 -115 -102 -80 Z" fill={character.hairColor} />
        </svg>
      </div>
    );
  }

  const walkSpeed = placement.walkSpeed ?? 1.8;
  const phase = frame * 0.21 * walkSpeed;
  const isWalking = placement.pose === 'walk';
  const isSitting = placement.pose === 'sit-crosslegged';

  const legSwing = isWalking ? Math.sin(phase) * 28 : 0;
  const kneeBendFront = isWalking ? Math.max(0, Math.cos(phase)) * 22 : 0;
  const kneeBendBack = isWalking ? Math.max(0, -Math.cos(phase)) * 22 : 0;
  const armSwing = isWalking ? -Math.sin(phase) * 22 : 0;
  const walkBob = isWalking ? Math.abs(Math.sin(phase)) * -9 : Math.sin(frame * 0.06) * 2.5;
  const gesture = (placement.gestureIntensity ?? 0.35) * Math.sin(frame * 0.14) * 14;
  const scarfFlutter = isWalking ? Math.sin(frame * 0.35) * 12 - 18 : Math.sin(frame * 0.08) * 5;

  const sleeveColor = wardrobe.topStyle === 'draped-wrap' ? sec : wardrobe.topColor;
  const upperArmFill = wardrobe.sleeveLength === 'sleeveless' ? character.skin : sleeveColor;
  const upperArmBackFill = wardrobe.sleeveLength === 'sleeveless' ? character.skinShadow : sleeveColor;
  const forearmFill = wardrobe.sleeveLength === 'long' ? sleeveColor : character.skin;
  const forearmBackFill = wardrobe.sleeveLength === 'long' ? sleeveColor : character.skinShadow;

  return (
    <div
      style={{
        position: 'absolute',
        left: worldX,
        top: worldY,
        transform: `translate(-50%, -100%) scale(${scale * flip}, ${scale})`,
        filter: placement.blurPx ? `blur(${placement.blurPx}px)` : undefined,
        pointerEvents: 'none',
      }}
    >
      <svg width="360" height="460" viewBox="-180 -440 360 460" style={{ overflow: 'visible' }}>
        <ellipse cx="0" cy="0" rx={isSitting ? 105 : 64} ry="14" fill="#000000" opacity="0.22" />

        <g transform={`translate(0, ${isSitting ? 55 + walkBob * 0.5 : walkBob})`}>
          {/* LEGS / LOWER GARMENT */}
          {isSitting ? (
            <g transform="translate(0, -68)">
              <path d="M -114 12 Q -120 -44 -42 -44 L 42 -44 Q 120 -44 114 12 Q 0 34 -114 12 Z" fill={wardrobe.bottomColor} stroke={ink} strokeWidth="4" />
              <ellipse cx="-62" cy="12" rx="28" ry="12" fill={shoe} stroke={ink} strokeWidth="3.2" />
              <ellipse cx="62" cy="12" rx="28" ry="12" fill={shoe} stroke={ink} strokeWidth="3.2" />
            </g>
          ) : wardrobe.bottomStyle === 'long-skirt' || wardrobe.bottomStyle === 'draped-bottom' ? (
            <g transform="translate(0, -162)">
              <path
                d={`M -48 0 L 48 0 L ${64 + legSwing * 0.45} 152 Q 0 162 ${-64 + legSwing * 0.45} 152 Z`}
                fill={wardrobe.bottomColor}
                stroke={ink}
                strokeWidth="3.8"
              />
              <path
                d={`M ${-61 + legSwing * 0.4} 134 Q 0 144 ${61 + legSwing * 0.4} 134 L ${64 + legSwing * 0.45} 152 Q 0 162 ${-64 + legSwing * 0.45} 152 Z`}
                fill={trim}
                stroke={ink}
                strokeWidth="2.4"
              />
              <ellipse cx="14" cy="158" rx="18" ry="8" fill={shoe} stroke={ink} strokeWidth="2.8" />
            </g>
          ) : (
            <g transform="translate(0, -162)">
              {[
                { x: -14, swing: -legSwing, knee: kneeBendBack, skinCol: character.skinShadow },
                { x: 14, swing: legSwing, knee: kneeBendFront, skinCol: character.skin },
              ].map((leg, i) => (
                <g key={i} transform={`translate(${leg.x}, 0) rotate(${leg.swing})`}>
                  <rect
                    x="-14"
                    y="0"
                    width="28"
                    height="82"
                    rx="11"
                    fill={wardrobe.bottomStyle === 'skirt' ? leg.skinCol : wardrobe.bottomColor}
                    stroke={ink}
                    strokeWidth="3.8"
                  />
                  <g transform={`translate(0, 74) rotate(${leg.knee})`}>
                    <rect
                      x="-12"
                      y="0"
                      width="24"
                      height="78"
                      rx="9"
                      fill={
                        wardrobe.bottomStyle === 'skirt' || wardrobe.bottomStyle === 'shorts'
                          ? leg.skinCol
                          : wardrobe.bottomColor
                      }
                      stroke={ink}
                      strokeWidth="3.8"
                    />
                    <ellipse cx="8" cy="80" rx="20" ry="9" fill={shoe} stroke={ink} strokeWidth="3.2" />
                  </g>
                </g>
              ))}
              {wardrobe.bottomStyle === 'skirt' && (
                <path d="M -46 -4 L 46 -4 L 68 86 Q 0 98 -68 86 Z" fill={wardrobe.bottomColor} stroke={ink} strokeWidth="3.8" />
              )}
            </g>
          )}

          {/* BACK ARM */}
          <g transform={`translate(-38, ${isSitting ? -195 : -278}) rotate(${-armSwing + (isSitting ? 16 : 6)})`}>
            <rect x="-12" y="0" width="24" height="66" rx="11" fill={upperArmBackFill} stroke={ink} strokeWidth="3.6" />
            <g transform={`translate(0, 58) rotate(${isSitting ? -12 : -18})`}>
              <rect x="-10" y="0" width="20" height="58" rx="9" fill={forearmBackFill} stroke={ink} strokeWidth="3.4" />
              <circle cx="0" cy="60" r="11" fill={character.skinShadow} stroke={ink} strokeWidth="3" />
              {placement.prop === 'staff' && (
                <rect x="-5" y="-165" width="11" height="265" rx="5" fill={trim} stroke={ink} strokeWidth="3.2" />
              )}
            </g>
          </g>

          {/* TORSO + WARDROBE */}
          <g transform={`translate(0, ${isSitting ? -160 : -240})`}>
            <path
              d="M -46 -48 Q 0 -58 46 -48 L 54 78 Q 0 88 -54 78 Z"
              fill={wardrobe.topStyle === 'draped-wrap' ? sec : wardrobe.topColor}
              stroke={ink}
              strokeWidth="4"
            />
            {(wardrobe.topStyle === 'shirt-button' || wardrobe.topStyle === 'tshirt') && !isSitting && (
              <g>
                <rect x="-53" y="64" width="106" height="14" rx="3" fill={shoe} stroke={ink} strokeWidth="2.6" />
                <rect x="-10" y="65" width="20" height="12" rx="2" fill={trim} stroke={ink} strokeWidth="2" />
              </g>
            )}
            {wardrobe.topStyle === 'tunic' && (
              <g>
                <path d="M -52 72 L -56 126 Q 0 136 56 126 L 52 72 Z" fill={wardrobe.topColor} stroke={ink} strokeWidth="3.8" />
                <rect x="-18" y="-54" width="36" height="14" rx="5" fill={wardrobe.topColor} stroke={ink} strokeWidth="3.2" />
              </g>
            )}
            {wardrobe.topStyle === 'shirt-button' && (
              <g>
                <polygon points="-24,-50 -4,-30 -30,-26" fill={wardrobe.topColor} stroke={ink} strokeWidth="2.8" />
                <polygon points="24,-50 4,-30 30,-26" fill={wardrobe.topColor} stroke={ink} strokeWidth="2.8" />
                <line x1="0" y1="-30" x2="0" y2="64" stroke={ink} strokeWidth="2.4" />
                {[-12, 10, 32, 52].map((by, i) => (
                  <circle key={i} cx="0" cy={by} r="3" fill={trim} stroke={ink} strokeWidth="1.4" />
                ))}
              </g>
            )}
            {wardrobe.topStyle === 'draped-wrap' && (
              <g>
                <path d="M -44 -46 L -14 -50 L 54 78 L 6 78 Z" fill={wardrobe.topColor} stroke={ink} strokeWidth="3.4" />
                <path d="M -22 -48 L 48 78 L 34 78 L -34 -46 Z" fill={trim} stroke={ink} strokeWidth="2" />
              </g>
            )}
            {wardrobe.topStyle === 'robe' && (
              <g>
                <path d="M -48 -46 Q 0 -22 48 -46 L 56 78 Q 0 88 -56 78 Z" fill={wardrobe.topColor} stroke={ink} strokeWidth="3.8" />
                <line x1="-34" y1="-44" x2="-42" y2="76" stroke={trim} strokeWidth="5" opacity="0.75" />
                <line x1="34" y1="-44" x2="42" y2="76" stroke={trim} strokeWidth="5" opacity="0.75" />
              </g>
            )}
            {(wardrobe.topStyle === 'jacket' || wardrobe.topStyle === 'coat') && (
              <g>
                <rect x="-18" y="-48" width="36" height="126" fill={sec} stroke={ink} strokeWidth="2.8" />
                <polygon points="-24,-48 -38,-4 -16,28 -18,-48" fill={wardrobe.topColor} stroke={ink} strokeWidth="3" />
                <polygon points="24,-48 38,-4 16,28 18,-48" fill={wardrobe.topColor} stroke={ink} strokeWidth="3" />
              </g>
            )}
            {wardrobe.topStyle === 'hoodie' && (
              <g>
                <path d="M -34 26 L 34 26 L 40 68 L -40 68 Z" fill={sec} opacity="0.35" stroke={ink} strokeWidth="2.6" />
                <line x1="-10" y1="-42" x2="-12" y2="4" stroke={trim} strokeWidth="3" strokeLinecap="round" />
                <line x1="10" y1="-42" x2="12" y2="4" stroke={trim} strokeWidth="3" strokeLinecap="round" />
              </g>
            )}
            {wardrobe.topStyle === 'dress' && (
              <rect x="-50" y="34" width="100" height="12" rx="4" fill={trim} stroke={ink} strokeWidth="2.4" />
            )}
            {wardrobe.necklace && (
              <g>
                {[-20, -12, -4, 4, 12, 20].map((bx, i) => (
                  <circle key={i} cx={bx} cy={-4 - Math.abs(bx) * 0.5} r="5" fill={trim} stroke={ink} strokeWidth="2" />
                ))}
              </g>
            )}
            {wardrobe.scarfColor && (
              <g transform="translate(-14, -44)">
                <path
                  d={`M 0 0 Q -48 ${10 + scarfFlutter} -88 ${16 + scarfFlutter * 1.4} L -84 ${34 + scarfFlutter * 1.4} Q -42 ${26 + scarfFlutter} 6 14 Z`}
                  fill={wardrobe.scarfColor}
                  stroke={ink}
                  strokeWidth="3.2"
                />
                <rect x="-12" y="-4" width="44" height="18" rx="6" fill={wardrobe.scarfColor} stroke={ink} strokeWidth="3.2" />
              </g>
            )}
          </g>

          {/* FRONT ARM */}
          <g
            transform={`translate(38, ${isSitting ? -195 : -278}) rotate(${
              placement.prop === 'lamp' ? -42 : armSwing - (isSitting ? 14 + gesture * 0.4 : 6)
            })`}
          >
            <rect x="-12" y="0" width="24" height="66" rx="11" fill={upperArmFill} stroke={ink} strokeWidth="3.6" />
            <g transform={`translate(0, 58) rotate(${placement.prop === 'lamp' ? -35 : isSitting ? -28 + gesture : -12})`}>
              <rect x="-10" y="0" width="20" height="58" rx="9" fill={forearmFill} stroke={ink} strokeWidth="3.4" />
              <circle cx="0" cy="60" r="11" fill={character.skin} stroke={ink} strokeWidth="3" />
              {placement.prop === 'book' && (
                <rect x="-12" y="52" width="32" height="42" rx="3" fill={trim} stroke={ink} strokeWidth="2.8" />
              )}
              {placement.prop === 'device' && (
                <rect x="-8" y="48" width="22" height="36" rx="4" fill="#38bdf8" stroke={ink} strokeWidth="2.8" />
              )}
              {placement.prop === 'lamp' && (
                <g transform="translate(6, 62) rotate(72)">
                  <path d="M -14 14 L 14 14 L 18 52 L -18 52 Z" fill="#fde68a" stroke={ink} strokeWidth="3" />
                  <rect x="-16" y="8" width="32" height="8" rx="3" fill={trim} stroke={ink} strokeWidth="2.5" />
                  <rect x="-20" y="50" width="40" height="10" rx="3" fill={trim} stroke={ink} strokeWidth="2.5" />
                </g>
              )}
            </g>
          </g>

          {/* HEAD */}
          <g transform={`translate(0, ${isSitting ? -262 : -344}) rotate(${Math.sin(frame * 0.06) * 2})`}>
            <rect x="-13" y="34" width="26" height="24" fill={character.skinShadow} stroke={ink} strokeWidth="3.2" />
            <ellipse cx="0" cy="0" rx="46" ry="54" fill={character.skin} stroke={ink} strokeWidth="4" />

            {character.hairStyle === 'short' && (
              <path d="M -46 -12 Q -46 -58 0 -58 Q 46 -58 46 -12 L 30 -28 L 0 -22 L -30 -28 Z" fill={character.hairColor} stroke={ink} strokeWidth="3.5" />
            )}
            {(character.hairStyle === 'long' || character.hairStyle === 'bob') && (
              <path
                d={
                  character.hairStyle === 'long'
                    ? 'M -48 -14 Q -52 -60 0 -60 Q 52 -60 48 -14 L 56 58 L 36 56 L 34 -18 Q 0 -34 -34 -18 L -36 56 L -56 58 Z'
                    : 'M -48 -14 Q -52 -60 0 -60 Q 52 -60 48 -14 L 52 24 L 34 22 L 34 -18 Q 0 -34 -34 -18 L -34 22 L -52 24 Z'
                }
                fill={character.hairColor}
                stroke={ink}
                strokeWidth="3.5"
              />
            )}
            {character.hairStyle === 'curly' && (
              <g fill={character.hairColor} stroke={ink} strokeWidth="3">
                {[-34, 0, 34].map((cx, i) => (
                  <circle key={i} cx={cx} cy={-44 - (i % 2) * 8} r="22" />
                ))}
              </g>
            )}
            {character.hairStyle === 'thin-wisps' && (
              <g>
                {[-16, 0, 16].map((x, idx) => (
                  <path key={idx} d={`M ${x} -52 Q ${x + 4} -64 ${x + 10} -68`} stroke={character.hairColor} strokeWidth="3.2" fill="none" />
                ))}
              </g>
            )}

            <g transform={`translate(0, -4) scale(1, ${1 - blink * 0.9})`}>
              <ellipse cx="-16" cy="0" rx="8.5" ry="6" fill="#faf9f7" stroke={ink} strokeWidth="2.4" />
              <circle cx="-14" cy="0" r="3.8" fill="#18181b" />
              <ellipse cx="16" cy="0" rx="8.5" ry="6" fill="#faf9f7" stroke={ink} strokeWidth="2.4" />
              <circle cx="18" cy="0" r="3.8" fill="#18181b" />
            </g>

            {wardrobe.glasses && (
              <g transform="translate(0, -4)" fill="none" stroke={ink} strokeWidth="2.5">
                <rect x="-28" y="-9" width="22" height="17" rx="4" />
                <rect x="6" y="-9" width="22" height="17" rx="4" />
                <line x1="-6" y1="0" x2="6" y2="0" />
              </g>
            )}

            {character.facialHair === 'long-beard' && (
              <path d="M -38 14 Q -36 74 0 110 Q 36 74 38 14 Q 14 26 0 24 Q -14 26 -38 14 Z" fill={character.hairColor} stroke={ink} strokeWidth="3.6" />
            )}
            {character.facialHair === 'short-beard' && (
              <path d="M -36 16 Q -32 52 0 58 Q 32 52 36 16 Q 12 28 0 26 Q -12 28 -36 16 Z" fill={character.hairColor} stroke={ink} strokeWidth="3.4" />
            )}

            <g transform="translate(0, 24)">
              <MouthViseme viseme={viseme} expression={activeExpression} ink={ink} />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};
