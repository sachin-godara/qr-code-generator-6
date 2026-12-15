/**
 * Pure Vector SVG Finder Eye Frame & Eyeball Emitters covering all 63
 * `EYE_FRAME_STYLES` and all 52 `EYEBALL_STYLES` (plus legacy/silhouette variants),
 * supporting `autoAlignEyes`, per-corner unlinked styles/colors, and genuine
 * transparent `fill-rule="evenodd"` cutouts. Zero DOM/React imports.
 */

import {
  circleD,
  escapeXml,
  fmt,
  fnv1aHash32,
  generateDeckledRect,
  insetQuad,
  polyD,
  rectD,
  roundedRectD,
  type Point2D,
} from './svgGeometry';

export type EyeCornerId = 'tl' | 'tr' | 'bl';

const AUTO_ALIGN_EYE_MAP: Record<string, Record<EyeCornerId, string>> = {
  droplet_tl: { tl: 'droplet_tl', tr: 'droplet_tr', bl: 'droplet_bl' },
  droplet_tr: { tl: 'droplet_tr', tr: 'droplet_tl', bl: 'droplet_br' },
  droplet_bl: { tl: 'droplet_bl', tr: 'droplet_br', bl: 'droplet_tl' },
  droplet_br: { tl: 'droplet_br', tr: 'droplet_bl', bl: 'droplet_tr' },
  perfect_leaf_tl: { tl: 'perfect_leaf_tl', tr: 'perfect_leaf_tr', bl: 'perfect_leaf_tr' },
  perfect_leaf_tr: { tl: 'perfect_leaf_tr', tr: 'perfect_leaf_tl', bl: 'perfect_leaf_tl' },
  leaf: { tl: 'leaf', tr: 'leaf_opposite', bl: 'leaf_opposite' },
  leaf_opposite: { tl: 'leaf_opposite', tr: 'leaf', bl: 'leaf' },
  left_rounded: { tl: 'left_rounded', tr: 'right_rounded', bl: 'left_rounded' },
  right_rounded: { tl: 'right_rounded', tr: 'left_rounded', bl: 'right_rounded' },
  shield: { tl: 'shield', tr: 'shield', bl: 'shield_opposite' },
  shield_opposite: { tl: 'shield_opposite', tr: 'shield_opposite', bl: 'shield' },
};

export function resolveAutoAlignedEyeStyle(
  style: string,
  corner: EyeCornerId,
  autoAlign: boolean
): string {
  if (!autoAlign) return style;
  return AUTO_ALIGN_EYE_MAP[style]?.[corner] ?? style;
}

const PINCHED_LEAF_PATH =
  'M 19.5 0 L 49.6 0 C 62.1 0 70 6.4 70 18.2 C 70 26.4 64.1 30.1 69.7 70 L 20.1 70 C 7.9 70 0 62.1 0 49.9 L 0 19.5 C 0 7 7 0 19.5 0 Z M 25.1 10.1 L 45.3 10.1 C 54.2 10.1 59.9 14.8 59.9 23.1 C 59.9 29.2 55.7 35.3 59.7 59.9 L 25.2 59.9 C 15.9 59.9 10.4 54.3 10.4 45.1 L 10.4 24.9 C 10.4 15.6 15.8 10.1 25.1 10.1 Z';

const SVG_EYE_FRAME_PATHS: Record<string, string> = {
  brush_seal:
    'M 14 0 H 56 Q 70 0 70 14 V 54 Q 70 64 68 70 H 14 Q 0 70 0 56 V 14 Q 0 0 14 0 Z M 18 11.5 H 52 Q 62 11.5 62 20 V 53 Q 62 58.5 55 58.5 H 18 Q 8 58.5 8 50 V 20 Q 8 11.5 18 11.5 Z',
  hud_bracket:
    'M 8 0 H 22 L 26 2.5 H 44 L 48 0 H 62 L 70 8 V 22 L 67.5 26 V 44 L 70 48 V 62 L 62 70 H 48 L 44 67.5 H 26 L 22 70 H 8 L 0 62 V 48 L 2.5 44 V 26 L 0 22 V 8 Z M 14 10 H 56 L 60 14 V 56 L 56 60 H 14 L 10 56 V 14 Z',
  royal_crest:
    'M 0 0 H 54 L 70 16 Q 66 43 70 70 Q 43 66 16 70 L 0 54 Z M 10 10 H 49 L 60 21 Q 57 41 60 60 Q 41 57 21 60 L 10 49 Z',
  cushion_bezel:
    'M 18 1.5 Q 35 -0.8 52 1.5 C 63 3 67 7 68.5 18 Q 70.8 35 68.5 52 C 67 63 63 67 52 68.5 Q 35 70.8 18 68.5 C 7 67 3 63 1.5 52 Q -0.8 35 1.5 18 C 3 7 7 3 18 1.5 Z M 19 10.5 H 51 A 8.5 8.5 0 0 1 59.5 19 V 51 A 8.5 8.5 0 0 1 51 59.5 H 19 A 8.5 8.5 0 0 1 10.5 51 V 19 A 8.5 8.5 0 0 1 19 10.5 Z',
  cyber_notch:
    'M 6 0 H 46 L 52 5 H 64 L 70 11 V 64 L 64 70 H 11 L 5 64 V 52 L 0 46 V 6 Z M 12 10 H 56 L 60 14 V 56 L 56 60 H 14 L 10 56 V 12 Z',
  nouveau_frame:
    'M 12 0 Q 35 3.5 58 0 A 12 12 0 0 1 70 12 Q 66.5 35 70 58 A 12 12 0 0 1 58 70 Q 35 66.5 12 70 A 12 12 0 0 1 0 58 Q 3.5 35 0 12 A 12 12 0 0 1 12 0 Z M 17 10.5 Q 35 12.5 53 10.5 A 6.5 6.5 0 0 1 59.5 17 Q 57.5 35 59.5 53 A 6.5 6.5 0 0 1 53 59.5 Q 35 57.5 17 59.5 A 6.5 6.5 0 0 1 10.5 53 Q 12.5 35 10.5 17 A 6.5 6.5 0 0 1 17 10.5 Z',
  ribbon_bezel:
    'M 5 0 H 65 L 70 5 V 12 H 66.5 V 58 H 70 V 65 L 65 70 H 5 L 0 65 V 58 H 3.5 V 12 H 0 V 5 Z M 12.5 10 H 57.5 V 60 H 12.5 Z',
  kintsugi_frame:
    'M 0 0 H 44 L 48 3.5 H 70 V 44 L 66.5 48 V 70 H 26 L 22 66.5 H 0 V 26 L 3.5 22 Z M 10 10 H 42 L 45 12.5 H 60 V 42 L 57.5 45 V 60 H 28 L 25 57.5 H 10 V 28 L 12.5 25 Z',
  fluted_frame:
    'M 10 0 H 20 L 22 2.5 H 28 L 30 0 H 40 L 42 2.5 H 48 L 50 0 H 60 A 10 10 0 0 1 70 10 V 20 L 67.5 22 V 28 L 70 30 V 40 L 67.5 42 V 48 L 70 50 V 60 A 10 10 0 0 1 60 70 H 50 L 48 67.5 H 42 L 40 70 H 30 L 28 67.5 H 22 L 20 70 H 10 A 10 10 0 0 1 0 60 V 50 L 2.5 48 V 42 L 0 40 V 30 L 2.5 28 V 22 L 0 20 V 10 A 10 10 0 0 1 10 0 Z M 16 10 H 54 A 6 6 0 0 1 60 16 V 54 A 6 6 0 0 1 54 60 H 16 A 6 6 0 0 1 10 54 V 16 A 6 6 0 0 1 16 10 Z',
  star_bezel:
    'M 0 0 Q 35 5 70 0 Q 65 35 70 70 Q 35 65 0 70 Q 5 35 0 0 Z M 25 11 H 45 A 14 14 0 0 1 59 25 V 45 A 14 14 0 0 1 45 59 H 25 A 14 14 0 0 1 11 45 V 25 A 14 14 0 0 1 25 11 Z',
  compass_drop:
    'M 35 0 A 35 35 0 0 1 70 35 V 70 H 35 A 35 35 0 0 1 0 35 A 35 35 0 0 1 35 0 Z M 35 10 A 25 25 0 0 1 60 35 V 60 H 35 A 25 25 0 0 1 10 35 A 25 25 0 0 1 35 10 Z',
  dry_brush_eye:
    'M 0.0 0.6 L 1.2 3.5 L 0.6 4.6 L 0.6 6.9 L 1.2 7.5 L 0.6 8.1 L 1.2 9.8 L 1.2 12.1 L 0.6 12.7 L 1.2 20.8 L 0.6 22.0 L 1.2 20.8 L 1.8 21.4 L 1.2 24.9 L 2.3 25.5 L 2.3 27.2 L 1.8 27.8 L 0.6 27.2 L 1.2 28.3 L 1.2 34.1 L 1.8 34.7 L 1.2 39.9 L 0.6 40.5 L 0.6 43.4 L 1.2 44.0 L 0.6 45.7 L 1.2 45.1 L 2.3 47.4 L 0.6 50.9 L 0.6 52.6 L 1.2 52.6 L 0.6 52.1 L 1.8 50.9 L 2.3 51.5 L 2.3 53.2 L 0.6 54.4 L 0.6 57.9 L 2.9 59.0 L 0.6 60.7 L 1.8 64.8 L 0.6 65.4 L 0.6 68.3 L 1.2 68.8 L 0.0 69.4 L 0.6 70.0 L 5.2 70.0 L 8.8 68.3 L 11.1 68.3 L 12.8 67.1 L 14.0 67.1 L 14.6 67.7 L 14.0 68.3 L 15.2 68.3 L 17.5 70.0 L 26.2 69.4 L 26.8 68.8 L 30.3 69.4 L 30.9 68.8 L 34.4 68.8 L 35.6 67.7 L 37.3 68.8 L 42.0 68.8 L 42.6 68.3 L 44.9 69.4 L 50.2 68.8 L 50.8 68.3 L 53.1 68.3 L 53.7 68.8 L 58.9 68.3 L 62.4 69.4 L 63.0 68.8 L 63.6 69.4 L 69.4 68.8 L 70.0 69.4 L 69.4 68.3 L 70.0 67.1 L 69.4 64.8 L 70.0 60.7 L 67.7 59.0 L 70.0 57.9 L 70.0 54.4 L 68.2 53.2 L 68.2 52.1 L 69.4 50.9 L 70.0 52.6 L 70.0 50.3 L 68.8 48.6 L 69.4 46.9 L 68.8 45.7 L 69.4 45.1 L 70.0 45.7 L 70.0 39.9 L 69.4 39.3 L 69.4 28.9 L 70.0 27.8 L 68.2 26.6 L 68.2 25.5 L 69.4 24.9 L 68.8 20.8 L 70.0 18.5 L 70.0 15.6 L 69.4 15.0 L 70.0 14.5 L 69.4 12.1 L 70.0 4.0 L 68.8 1.2 L 63.6 0.6 L 59.5 1.7 L 57.2 1.2 L 50.8 1.7 L 46.1 0.6 L 43.2 1.7 L 42.0 1.2 L 37.9 1.2 L 35.6 2.3 L 34.4 1.2 L 29.2 1.2 L 28.6 0.6 L 26.8 1.2 L 26.2 0.6 L 17.5 0.0 L 15.8 1.7 L 14.0 1.7 L 14.6 2.3 L 14.0 2.9 L 12.8 2.9 L 10.5 1.7 L 8.8 1.7 L 8.2 0.6 Z M 10.5 7.5 L 12.8 8.7 L 12.2 9.3 L 15.8 9.3 L 16.9 7.5 L 18.1 7.5 L 19.2 8.7 L 17.5 9.3 L 19.8 9.3 L 22.2 8.1 L 23.9 8.7 L 24.5 8.1 L 25.1 9.3 L 27.4 9.3 L 28.0 9.8 L 31.5 8.7 L 42.0 8.7 L 43.2 9.8 L 42.6 8.7 L 43.2 8.1 L 45.5 8.1 L 46.1 8.7 L 46.7 8.1 L 50.2 8.1 L 51.3 9.3 L 54.2 9.3 L 54.8 9.8 L 56.0 8.7 L 56.6 9.8 L 58.9 8.7 L 60.7 8.7 L 61.8 9.8 L 62.4 11.6 L 61.8 13.9 L 62.4 19.7 L 61.8 20.2 L 61.3 26.0 L 62.4 28.3 L 61.8 28.9 L 62.4 35.3 L 61.3 39.3 L 60.7 52.6 L 62.4 55.0 L 62.4 56.1 L 63.0 55.5 L 63.6 56.1 L 63.6 57.3 L 61.3 61.3 L 58.9 61.3 L 58.3 60.7 L 56.0 61.3 L 54.8 60.2 L 54.2 60.7 L 51.3 60.7 L 49.6 61.9 L 46.7 61.9 L 46.1 61.3 L 44.3 62.5 L 42.6 61.3 L 43.2 60.7 L 42.0 61.3 L 24.5 60.7 L 25.1 61.3 L 24.5 61.9 L 23.3 61.3 L 21.6 61.9 L 19.8 60.7 L 17.5 60.7 L 17.5 61.3 L 18.1 60.7 L 19.2 61.3 L 18.1 62.5 L 16.9 62.5 L 15.8 60.7 L 12.2 60.7 L 12.8 61.3 L 10.5 62.5 L 8.2 60.2 L 7.6 56.1 L 9.9 53.2 L 9.3 38.8 L 8.2 35.3 L 8.8 33.6 L 8.8 28.9 L 8.2 28.3 L 9.3 26.6 L 9.3 24.3 L 8.8 23.7 L 9.3 23.1 L 9.3 20.8 L 8.2 19.7 L 8.8 17.4 L 8.8 13.3 L 8.2 12.1 L 8.8 9.8 Z',
  deckle_edge:
    'M 0.8 1.0 L 3.7 0.9 L 6.5 1.0 L 9.4 1.3 L 12.2 0.7 L 15.1 0.3 L 17.9 -0.2 L 20.8 0.1 L 23.6 1.0 L 26.5 0.7 L 29.3 0.9 L 32.1 1.2 L 35.0 1.1 L 37.9 1.1 L 40.7 0.5 L 43.5 0.9 L 46.4 1.6 L 49.2 1.0 L 52.1 0.7 L 54.9 0.2 L 57.8 0.2 L 60.6 0.5 L 63.5 0.2 L 66.3 0.7 L 69.0 0.8 L 68.9 3.7 L 68.9 6.5 L 69.3 9.4 L 69.0 12.2 L 68.8 15.1 L 69.4 17.9 L 69.2 20.8 L 69.1 23.6 L 69.2 26.5 L 69.5 29.3 L 70.3 32.1 L 69.7 35.0 L 69.0 37.9 L 69.0 40.7 L 68.7 43.5 L 68.8 46.4 L 68.5 49.2 L 68.8 52.1 L 69.8 54.9 L 69.4 57.8 L 69.1 60.6 L 69.1 63.5 L 69.2 66.3 L 69.2 69.4 L 66.4 69.3 L 63.5 69.4 L 60.7 69.7 L 57.8 69.1 L 55.0 68.7 L 52.1 68.2 L 49.2 68.5 L 46.4 69.4 L 43.5 69.1 L 40.7 69.3 L 37.9 69.6 L 35.0 69.5 L 32.1 69.5 L 29.3 68.9 L 26.5 69.3 L 23.6 70.0 L 20.8 69.4 L 17.9 69.1 L 15.1 68.6 L 12.2 68.6 L 9.4 68.9 L 6.5 68.6 L 3.7 69.1 L 0.6 69.2 L 0.5 66.4 L 0.5 63.5 L 0.9 60.7 L 0.6 57.8 L 0.4 55.0 L 1.0 52.1 L 0.8 49.2 L 0.7 46.4 L 0.8 43.5 L 1.1 40.7 L 1.9 37.9 L 1.3 35.0 L 0.6 32.1 L 0.6 29.3 L 0.3 26.5 L 0.4 23.6 L 0.1 20.8 L 0.4 17.9 L 1.4 15.1 L 1.0 12.2 L 0.7 9.4 L 0.7 6.5 L 0.8 3.7 Z M 10.2 10.3 L 12.7 9.7 L 15.2 9.7 L 17.6 10.1 L 20.1 10.4 L 22.6 10.3 L 25.1 10.4 L 27.6 10.5 L 30.0 10.1 L 32.5 11.1 L 35.0 10.6 L 37.5 9.8 L 40.0 9.5 L 42.4 9.8 L 44.9 9.9 L 47.4 10.1 L 49.9 10.7 L 52.4 9.9 L 54.8 10.3 L 57.3 10.6 L 59.6 10.2 L 59.7 12.7 L 59.9 15.2 L 60.1 17.6 L 60.7 20.1 L 59.6 22.6 L 59.8 25.1 L 60.1 27.6 L 60.0 30.0 L 59.5 32.5 L 59.3 35.0 L 59.3 37.5 L 59.1 40.0 L 60.3 42.4 L 60.3 44.9 L 59.9 47.4 L 59.9 49.9 L 60.2 52.4 L 60.0 54.8 L 59.9 57.3 L 59.8 59.9 L 57.3 59.3 L 54.8 59.3 L 52.4 59.7 L 49.9 60.0 L 47.4 59.9 L 44.9 60.0 L 42.4 60.1 L 40.0 59.7 L 37.5 60.7 L 35.0 60.2 L 32.5 59.4 L 30.0 59.1 L 27.6 59.4 L 25.1 59.5 L 22.6 59.7 L 20.1 60.3 L 17.6 59.5 L 15.2 59.9 L 12.7 60.2 L 10.0 59.8 L 10.1 57.3 L 10.3 54.8 L 10.5 52.4 L 11.1 49.9 L 10.0 47.4 L 10.2 44.9 L 10.5 42.4 L 10.4 40.0 L 9.9 37.5 L 9.7 35.0 L 9.7 32.5 L 9.5 30.0 L 10.7 27.6 L 10.7 25.1 L 10.3 22.6 L 10.3 20.1 L 10.6 17.6 L 10.4 15.2 L 10.3 12.7 Z',
  keystone_tilt:
    'M 0 0 L 62 3 Q 70 3.5 70 11.5 L 66 63 Q 65.5 70 58.5 70 L 8 67 Q 2 66.5 1.5 60.5 Z M 10.5 10.5 L 53.5 12.8 Q 59.5 13.2 59.5 19.2 L 56.5 54 Q 56 59.5 50.5 59.5 L 15.5 57.5 Q 11 57.2 10.7 52.5 Z',
  liquid_pinch:
    'M 20 0 H 50 C 63 0 70 7 70 20 C 70 31 65 44 70 70 C 44 65 31 70 20 70 C 7 70 0 63 0 50 V 20 C 0 7 7 0 20 0 Z M 24 10 H 46 C 55 10 60 15 60 24 C 60 33 56.5 43 60 60 C 43 56.5 33 60 24 60 C 15 60 10 55 10 46 V 24 C 10 15 15 10 24 10 Z',
  carved_seal:
    'M 1.0 0.7 L 5.9 0.7 L 10.7 1.1 L 15.6 1.2 L 20.4 0.9 L 25.3 0.6 L 30.1 0.5 L 35.0 0.7 L 39.9 1.1 L 44.7 1.2 L 49.6 1.2 L 54.4 1.1 L 59.3 1.3 L 64.1 1.6 L 68.5 1.0 L 68.2 5.9 L 68.5 10.7 L 69.3 15.6 L 70.0 20.4 L 70.2 25.3 L 70.0 30.1 L 69.8 35.0 L 69.7 39.9 L 69.7 44.7 L 69.4 49.6 L 68.9 54.4 L 68.3 59.3 L 68.3 64.1 L 69.0 68.7 L 64.1 68.7 L 59.3 69.1 L 54.4 69.2 L 49.6 68.9 L 44.7 68.6 L 39.9 68.5 L 35.0 68.7 L 30.1 69.1 L 25.3 69.2 L 20.4 69.2 L 15.6 69.1 L 10.7 69.3 L 5.9 69.6 L 0.5 69.0 L 0.2 64.1 L 0.5 59.3 L 1.3 54.4 L 2.0 49.6 L 2.2 44.7 L 2.0 39.9 L 1.8 35.0 L 1.7 30.1 L 1.7 25.3 L 1.4 20.4 L 0.9 15.6 L 0.3 10.7 L 0.3 5.9 Z M 10.5 10.8 L 14.6 10.7 L 18.7 10.3 L 22.8 10.1 L 26.8 10.0 L 30.9 9.7 L 35.0 9.6 L 39.1 10.1 L 43.2 10.8 L 47.2 11.0 L 51.3 10.7 L 55.4 10.6 L 59.4 10.5 L 59.3 14.6 L 59.3 18.7 L 59.3 22.8 L 59.0 26.8 L 58.9 30.9 L 59.3 35.0 L 60.1 39.1 L 60.4 43.2 L 60.2 47.2 L 60.0 51.3 L 59.8 55.4 L 59.5 59.6 L 55.4 59.2 L 51.3 58.9 L 47.2 59.2 L 43.2 59.6 L 39.1 59.4 L 35.0 59.0 L 30.9 59.0 L 26.8 59.2 L 22.8 59.3 L 18.7 59.3 L 14.6 59.6 L 10.2 59.5 L 9.8 55.4 L 9.8 51.3 L 10.4 47.2 L 10.6 43.2 L 10.6 39.1 L 10.8 35.0 L 11.0 30.9 L 10.8 26.8 L 10.4 22.8 L 10.6 18.7 L 10.9 14.6 Z',
  ink_pool:
    'M 7 0.5 Q 35 2.4 63 0.5 C 68.2 0.1 69.9 1.8 69.5 7 Q 67.6 35 69.5 63 C 69.9 68.2 68.2 69.9 63 69.5 Q 35 67.6 7 69.5 C 1.8 69.9 0.1 68.2 0.5 63 Q 2.4 35 0.5 7 C 0.1 1.8 1.8 0.1 7 0.5 Z M 14 10.5 Q 35 11.8 56 10.5 C 58.8 10.3 59.7 11.2 59.5 14 Q 58.2 35 59.5 56 C 59.7 58.8 58.8 59.7 56 59.5 Q 35 58.2 14 59.5 C 11.2 59.7 10.3 58.8 10.5 56 Q 11.8 35 10.5 14 C 10.3 11.2 11.2 10.3 14 10.5 Z',
  atelier_miter: 'M 2.8 0 H 70 V 70 H 0 V 2.8 L 10.5 13.3 V 59.5 H 59.5 V 10.5 H 13.3 Z',
  optical_twist:
    'M 4 0 H 66 A 4 4 0 0 1 70 4 V 66 A 4 4 0 0 1 66 70 H 4 A 4 4 0 0 1 0 66 V 4 A 4 4 0 0 1 4 0 Z M 12.8 9.3 L 60.7 12.8 L 57.2 60.7 L 9.3 57.2 Z',
  drafting_cross:
    'M 3 0 H 12.5 V 3 H 57.5 V 0 H 67 V 3 H 70 V 12.5 H 67 V 57.5 H 70 V 67 H 67 V 70 H 57.5 V 67 H 12.5 V 70 H 3 V 67 H 0 V 57.5 H 3 V 12.5 H 0 V 3 H 3 Z M 12.5 12.5 H 57.5 V 57.5 H 12.5 Z',
  didot_frame:
    'M 0 0 H 62 A 8 8 0 0 1 70 8 V 70 H 8 A 8 8 0 0 1 0 62 Z M 7.4 12.2 H 58.6 A 4 4 0 0 1 62.6 16.2 V 57.8 H 11.4 A 4 4 0 0 1 7.4 53.8 Z',
  ceramic_tile:
    'M 11 0.8 Q 35 -0.4 49 0.8 C 61 1.6 68.8 9 69.4 21 Q 70.4 35 69.2 57 C 68.8 64.8 64.5 69 57 69.4 Q 35 70.4 18 69.4 C 7 68.8 1.2 62 0.6 52 Q -0.4 35 0.6 11 C 1 4.5 4.5 1 11 0.8 Z M 18 10.6 Q 35 9.8 45 10.6 C 53.5 11.2 59.2 16.5 59.6 25 Q 60.2 35 59.5 51 C 59.2 56.5 56.2 59.4 51 59.6 Q 35 60.2 22 59.6 C 14.5 59.2 10.8 54.5 10.4 47 Q 9.8 35 10.4 18 C 10.7 13.2 13.2 10.8 18 10.6 Z',
  molten_wax:
    'M 12 1 H 56 C 64.5 1 69 5.5 69 14 V 48 C 69 57 70.5 63.5 68 68 C 65 71.5 56 70.2 46 68.8 C 36 67.5 24 68.5 13 68.5 C 5 68.5 1 64 1 56 V 12 C 1 5.5 5.5 1 12 1 Z M 17 10.5 H 52 C 56.8 10.5 59.5 13.2 59.5 18 V 48 C 59.5 54 58.2 58.5 52 58.5 C 44 58.5 34 57.6 18 58.2 C 13.2 58.4 10.5 55.5 10.5 51 V 17 C 10.5 13.2 13.2 10.5 17 10.5 Z',
  speed_shear:
    'M 8 0 H 56 C 65 0 70 5.5 68.8 14.5 L 62 70 H 14 C 5 70 0 64.5 1.2 55.5 Z M 16.5 10 H 50.5 C 56.5 10 59.5 13.5 58.7 19.5 L 53.5 60 H 19.5 C 13.5 60 10.5 56.5 11.3 50.5 Z',
  stealth_delta:
    'M 0 0 L 54 4 L 70 20 V 70 H 20 L 4 54 Z M 10.5 10.5 L 49.5 13.5 L 59.8 23.8 V 59.8 H 23.8 L 13.5 49.5 Z',
  slash_leaf:
    'M 0 0 L 70 5 V 48 A 22 22 0 0 1 48 70 H 24 A 22 22 0 0 1 2 48 Z M 10.2 10.6 L 59.8 14.2 V 46 A 14 14 0 0 1 45.8 60 H 26 A 14 14 0 0 1 12 46 Z',
  sweep_hook:
    'M 0 0 L 54 4.5 Q 70 5.8 70 22 V 70 H 19 C 7 70 2.5 58 1.2 38 Z M 10.5 10.5 L 48.5 13.8 Q 59.8 14.8 59.8 26 V 59.8 H 23.5 C 15.2 59.8 12.2 51.5 11.2 37 Z',
  diamond_kite:
    'M 0 0 L 51 2.2 C 63 2.8 68 8 67.5 20 L 65.5 57 Q 65 66 57 65.5 L 20 67.5 C 8 68 2.8 63 2.2 51 Z M 10.5 10.5 L 46.5 12 C 54.8 12.4 58 16 57.6 24 L 56.2 51.5 Q 55.8 56.2 51.5 55.8 L 24 57.6 C 16 58 12.4 54.8 12 46.5 Z',
  crescent_shield:
    'M 18 0 H 52 C 64 0 70 7 69 19 L 64.5 70 H 16 C 5.5 70 0 64.5 0 54 V 18 C 0 7 7 0 18 0 Z M 21 10 H 49 C 56.5 10 59.8 14 59.2 21.5 L 55.5 60 H 19 C 13 60 10 57 10 51 V 21 C 10 14 14 10 21 10 Z',
  diagonal_blade:
    'M 0 0 L 49 3.8 Q 66.2 5 67.2 21.3 L 70 70 L 21.3 67.2 Q 5 66.2 3.8 49 Z M 10.5 10.5 L 44.5 13.2 Q 56.8 14 57.5 25.8 L 59.5 59.5 L 25.8 57.5 Q 14 56.8 13.2 44.5 Z',
  aero_wedge:
    'M 0 0 Q 32 0.4 55 4.2 C 65 5.8 70 11 70 21 V 70 H 21 C 11 70 5.8 65 4.2 55 Q 0.4 32 0 0 Z M 10.2 10.2 Q 34 10.6 49 13.2 C 56 14.5 59.8 18.2 59.8 25 V 59.8 H 25 C 18.2 59.8 14.5 56 13.2 49 Q 10.6 34 10.2 10.2 Z',
  tapered_shield:
    'M 10 0 H 60 Q 70 0 69.2 10 L 65.8 59 Q 65 70 54 70 H 16 Q 5 70 4.2 59 L 0.8 10 Q 0 0 10 0 Z M 16 10 H 54 Q 60 10 59.5 16 L 56.8 53 Q 56.2 60 49.5 60 H 20.5 Q 13.8 60 13.2 53 L 10.5 16 Q 10 10 16 10 Z',
  asym_wing:
    'M 0 0 L 44 2.8 C 60 3.8 70 14 70 30 V 70 H 11 Q 5.5 70 5 64.5 Z M 10.2 10.2 L 42 12.2 C 53 12.9 59.8 19.8 59.8 31 V 59.8 H 18 Q 14.2 59.8 13.8 56 Z',
  curved_talon:
    'M 0 0 Q 28 5.2 56 5.2 C 65 5.2 70 10.2 70 19.5 V 70 H 19.5 C 10.2 70 5.2 65 5.2 56 Q 5.2 28 0 0 Z M 10.8 10.8 Q 31 14.6 50.5 14.6 C 56.5 14.6 59.8 18 59.8 24 V 59.8 H 24 C 18 59.8 14.6 56.5 14.6 50.5 Q 14.6 31 10.8 10.8 Z',
  reverse_flare:
    'M 22 2.5 L 55 0.6 C 63 0.2 67 4.2 67.5 12 L 70 70 L 12 67.5 C 4.2 67 0.2 63 0.6 55 L 2.5 22 C 3.2 10 10 3.2 22 2.5 Z M 25 12.2 L 50.5 10.8 C 55.8 10.5 58 13 58.3 18 L 60 60 L 18 58.3 C 13 58 10.5 55.8 10.8 50.5 L 12.2 25 C 12.8 17 17 12.8 25 12.2 Z',
};

function roundedQuadD(pts: ReadonlyArray<Point2D>, radii: ReadonlyArray<number>): string {
  const n = pts.length;
  const cmds: string[] = [];
  for (let idx = 0; idx < n; idx++) {
    const pPrev = pts[(idx - 1 + n) % n];
    const pCurr = pts[idx];
    const pNext = pts[(idx + 1) % n];
    const rad = radii[idx];
    const v1x = pPrev[0] - pCurr[0];
    const v1y = pPrev[1] - pCurr[1];
    const v2x = pNext[0] - pCurr[0];
    const v2y = pNext[1] - pCurr[1];
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    if (rad <= 0.01 || l1 < 1e-6 || l2 < 1e-6) {
      cmds.push(`${cmds.length === 0 ? 'M' : 'L'}${fmt(pCurr[0])},${fmt(pCurr[1])}`);
    } else {
      const d = Math.min(rad, l1 * 0.45, l2 * 0.45);
      const ax = pCurr[0] + (v1x / l1) * d;
      const ay = pCurr[1] + (v1y / l1) * d;
      const bx = pCurr[0] + (v2x / l2) * d;
      const by = pCurr[1] + (v2y / l2) * d;
      cmds.push(`${cmds.length === 0 ? 'M' : 'L'}${fmt(ax)},${fmt(ay)}`);
      cmds.push(`Q${fmt(pCurr[0])},${fmt(pCurr[1])} ${fmt(bx)},${fmt(by)}`);
    }
  }
  cmds.push('Z');
  return cmds.join('');
}

function ringRadiiD(
  px: number,
  py: number,
  s: number,
  rTl: number,
  rTr: number,
  rBr: number,
  rBl: number,
  thickness = 1.0
): string {
  const w = 7.0 * s;
  const t = thickness * s;
  const riTl = rTl > 0 ? Math.max(0.0, rTl - t) : 0.0;
  const riTr = rTr > 0 ? Math.max(0.0, rTr - t) : 0.0;
  const riBr = rBr > 0 ? Math.max(0.0, rBr - t) : 0.0;
  const riBl = rBl > 0 ? Math.max(0.0, rBl - t) : 0.0;
  const dOut = roundedRectD(px, py, w, w, rTl, rTr, rBr, rBl);
  const dIn = roundedRectD(px + t, py + t, w - 2 * t, w - 2 * t, riTl, riTr, riBr, riBl, true);
  return `${dOut} ${dIn}`;
}

export function emitEyeFrameSvg(
  px: number,
  py: number,
  s: number,
  style: string,
  fillPaint: string,
  corner: EyeCornerId = 'tl'
): string {
  if (style === 'none') return '';
  const w = 7.0 * s;
  const cx = px + 3.5 * s;
  const cy = py + 3.5 * s;
  const fillAttr = escapeXml(fillPaint);

  if (style === 'pinched_leaf' || style in SVG_EYE_FRAME_PATHS) {
    const rawD = style === 'pinched_leaf' ? PINCHED_LEAF_PATH : SVG_EYE_FRAME_PATHS[style];
    const sc = w / 70.0;
    let xf: string;
    if (corner === 'tr') {
      xf = `translate(${fmt(px + w)},${fmt(py)}) scale(-${fmt(sc)},${fmt(sc)})`;
    } else if (corner === 'bl') {
      xf = `translate(${fmt(px)},${fmt(py + w)}) scale(${fmt(sc)},-${fmt(sc)})`;
    } else {
      xf = `translate(${fmt(px)},${fmt(py)}) scale(${fmt(sc)})`;
    }
    return `<path d="${escapeXml(rawD)}" transform="${xf}" fill="${fillAttr}" fill-rule="evenodd"/>`;
  }

  const r = 1.75 * s;
  const plR = 3.5 * s;
  let d: string;

  if (style === 'square') {
    d = ringRadiiD(px, py, s, 0, 0, 0, 0);
  } else if (style === 'rounded') {
    d = ringRadiiD(px, py, s, r, r, r, r);
  } else if (style === 'squircle') {
    d = ringRadiiD(px, py, s, 2.5 * s, 2.5 * s, 2.5 * s, 2.5 * s);
  } else if (style === 'circle') {
    d = `${circleD(cx, cy, 3.5 * s)} ${circleD(cx, cy, 2.5 * s, true)}`;
  } else if (style === 'minimal_ring') {
    d = ringRadiiD(px, py, s, 1.5 * s, 1.5 * s, 1.5 * s, 1.5 * s, 0.6);
  } else if (style === 'ultra_thin_square') {
    d = ringRadiiD(px, py, s, 0, 0, 0, 0, 0.4);
  } else if (style === 'ultra_thin_circle') {
    d = `${circleD(cx, cy, 3.5 * s)} ${circleD(cx, cy, 3.1 * s, true)}`;
  } else if (style === 'leaf') {
    d = ringRadiiD(px, py, s, 0, r, 0, r);
  } else if (style === 'leaf_opposite') {
    d = ringRadiiD(px, py, s, r, 0, r, 0);
  } else if (style === 'perfect_leaf_tl') {
    d = ringRadiiD(px, py, s, 0, plR, 0, plR);
  } else if (style === 'perfect_leaf_tr' || style === 'perfect_leaf') {
    d = ringRadiiD(px, py, s, plR, 0, plR, 0);
  } else if (style === 'shield') {
    d = ringRadiiD(px, py, s, 0, 0, r, r);
  } else if (style === 'shield_opposite') {
    d = ringRadiiD(px, py, s, r, r, 0, 0);
  } else if (style === 'left_rounded') {
    d = ringRadiiD(px, py, s, r, 0, 0, r);
  } else if (style === 'right_rounded') {
    d = ringRadiiD(px, py, s, 0, r, r, 0);
  } else if (style === 'droplet_tl') {
    d = ringRadiiD(px, py, s, 0, r, r, r);
  } else if (style === 'droplet_tr') {
    d = ringRadiiD(px, py, s, r, 0, r, r);
  } else if (style === 'droplet_bl') {
    d = ringRadiiD(px, py, s, r, r, r, 0);
  } else if (style === 'droplet' || style === 'droplet_br') {
    d = ringRadiiD(px, py, s, r, r, 0, r);
  } else if (style === 'solid_square_circle_cut') {
    d = `${rectD(px, py, w, w)} ${circleD(cx, cy, 2.5 * s, true)}`;
  } else if (style === 'octagon' || style === 'crystal_frame') {
    const d1 = style === 'octagon' ? 1.75 * s : s;
    const pOut: Point2D[] = [
      [px + d1, py],
      [px + w - d1, py],
      [px + w, py + d1],
      [px + w, py + w - d1],
      [px + w - d1, py + w],
      [px + d1, py + w],
      [px, py + w - d1],
      [px, py + d1],
    ];
    const ix = px + s;
    const iy = py + s;
    const iw = 5.0 * s;
    const d2 = style === 'octagon' ? (d1 * 5.0) / 7.0 : s;
    const pIn: Point2D[] = [
      [ix + d2, iy],
      [ix, iy + d2],
      [ix, iy + iw - d2],
      [ix + d2, iy + iw],
      [ix + iw - d2, iy + iw],
      [ix + iw, iy + iw - d2],
      [ix + iw, iy + d2],
      [ix + iw - d2, iy],
    ];
    d = `${polyD(pOut)} ${polyD(pIn)}`;
  } else if (style === 'diamond') {
    d = `${polyD([[cx, py], [px + w, cy], [cx, py + w], [px, cy]])} ${polyD([
      [cx, py + 1.4 * s],
      [px + 1.4 * s, cy],
      [cx, py + 5.6 * s],
      [px + 5.6 * s, cy],
    ])}`;
  } else if (style === 'hexagon') {
    const hex = (rad: number, rev = false) => {
      const pts: Point2D[] = [];
      for (let k = 0; k < 6; k++) {
        const i = rev ? 5 - k : k;
        const ang = (i * Math.PI) / 3 - Math.PI / 2;
        pts.push([cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)]);
      }
      return polyD(pts);
    };
    d = `${hex(3.5 * s)} ${hex(2.4 * s, true)}`;
  } else if (style === 'arch_frame') {
    const dOut =
      `M${fmt(px)},${fmt(py + 3.5 * s)}` +
      `A${fmt(3.5 * s)},${fmt(3.5 * s)} 0 0 1 ${fmt(px + w)},${fmt(py + 3.5 * s)}` +
      `V${fmt(py + w)}H${fmt(px)}Z`;
    const dIn =
      `M${fmt(px + s)},${fmt(py + 3.5 * s)}` +
      `V${fmt(py + 6.0 * s)}H${fmt(px + 6.0 * s)}V${fmt(py + 3.5 * s)}` +
      `A${fmt(2.5 * s)},${fmt(2.5 * s)} 0 0 0 ${fmt(px + s)},${fmt(py + 3.5 * s)}Z`;
    d = `${dOut} ${dIn}`;
  } else if (style === 'camera_lens') {
    const rOut = 3.5 * s;
    const rIn = 2.5 * s;
    const sectors: string[] = [];
    const gapDeg = 12.0;
    const skew = (10.0 * Math.PI) / 180;
    for (let i = 0; i < 6; i++) {
      const a0 = ((i * 60 + gapDeg * 0.5) * Math.PI) / 180;
      const a1 = (((i + 1) * 60 - gapDeg * 0.5) * Math.PI) / 180;
      const p1: Point2D = [cx + rOut * Math.cos(a0), cy + rOut * Math.sin(a0)];
      const p2: Point2D = [cx + rOut * Math.cos(a1), cy + rOut * Math.sin(a1)];
      const p3: Point2D = [cx + rIn * Math.cos(a1 + skew), cy + rIn * Math.sin(a1 + skew)];
      const p4: Point2D = [cx + rIn * Math.cos(a0 + skew), cy + rIn * Math.sin(a0 + skew)];
      sectors.push(
        `M${fmt(p1[0])},${fmt(p1[1])}` +
          `A${fmt(rOut)},${fmt(rOut)} 0 0 1 ${fmt(p2[0])},${fmt(p2[1])}` +
          `L${fmt(p3[0])},${fmt(p3[1])}` +
          `A${fmt(rIn)},${fmt(rIn)} 0 0 0 ${fmt(p4[0])},${fmt(p4[1])}Z`
      );
    }
    d = sectors.join(' ');
  } else if (style === 'circuit_trace') {
    const pOut: Point2D[] = [
      [px, py],
      [px + 2.0 * s, py],
      [px + 2.0 * s, py + 0.8 * s],
      [px + 3.5 * s, py + 0.8 * s],
      [px + 3.5 * s, py],
      [px + 5.5 * s, py],
      [px + w, py + 1.5 * s],
      [px + w, py + w],
      [px + 1.5 * s, py + w],
      [px, py + 5.5 * s],
    ];
    d = `${polyD(pOut)} ${rectD(px + s, py + s, 5.0 * s, 5.0 * s, true)}`;
  } else if (style === 'cushion_cut') {
    const pts: Point2D[] = [];
    const steps = 20;
    const ce = (p1: Point2D, p2: Point2D, bowV: Point2D) => {
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        const bow = Math.sin(t * Math.PI) * 0.4 * s;
        pts.push([
          px + (p1[0] + t * (p2[0] - p1[0])) * s + bow * bowV[0],
          py + (p1[1] + t * (p2[1] - p1[1])) * s + bow * bowV[1],
        ]);
      }
    };
    ce([0, 0], [7, 0], [0, -1]);
    ce([7, 0], [7, 7], [1, 0]);
    ce([7, 7], [0, 7], [0, 1]);
    ce([0, 7], [0, 0], [-1, 0]);
    d = `${polyD(pts)} ${rectD(px + s, py + s, 5.0 * s, 5.0 * s, true)}`;
  } else if (style === 'split_crosshairs') {
    const gap = 0.3 * s;
    const tl = polyD([[px, py], [cx - gap, py], [cx - gap, py + s], [px + s, py + s], [px + s, cy - gap], [px, cy - gap]]);
    const tr = polyD([[cx + gap, py], [px + w, py], [px + w, cy - gap], [px + 6 * s, cy - gap], [px + 6 * s, py + s], [cx + gap, py + s]]);
    const br = polyD([[px + 6 * s, cy + gap], [px + w, cy + gap], [px + w, py + w], [cx + gap, py + w], [cx + gap, py + 6 * s], [px + 6 * s, py + 6 * s]]);
    const bl = polyD([[px, cy + gap], [px + s, cy + gap], [px + s, py + 6 * s], [cx - gap, py + 6 * s], [cx - gap, py + w], [px, py + w]]);
    return `<path d="${tl} ${tr} ${br} ${bl}" fill="${fillAttr}" fill-rule="nonzero"/>`;
  } else if (style === 'geometric_deco') {
    const pts: Point2D[] = [
      [px, py + s],
      [px + s, py],
      [px + w - s, py],
      [px + w, py + s],
      [px + w, py + w - s],
      [px + w - s, py + w],
      [px + s, py + w],
      [px, py + w - s],
    ];
    d = `${polyD(pts)} ${rectD(px + s, py + s, 5.0 * s, 5.0 * s, true)}`;
  } else if (style === 'superellipse_square') {
    const pts: Point2D[] = [];
    const a = 3.5 * s;
    const n = 5.0;
    for (let th = 0; th < 360; th += 3) {
      const t = (th * Math.PI) / 180;
      const ct = Math.cos(t);
      const st = Math.sin(t);
      const mod = 1.0 + 0.05 * Math.sin(16.0 * t);
      pts.push([
        cx + a * Math.abs(ct) ** (2.0 / n) * (ct >= 0 ? 1 : -1) * mod,
        cy + a * Math.abs(st) ** (2.0 / n) * (st >= 0 ? 1 : -1) * mod,
      ]);
    }
    d = `${polyD(pts)} ${rectD(px + 1.2 * s, py + 1.2 * s, 4.6 * s, 4.6 * s, true)}`;
  } else if (style === 'perspective_warped') {
    let oq: Point2D[] = [
      [px, py],
      [px + w, py + s],
      [px + w, py + w],
      [px + s, py + w],
    ];
    if (corner === 'tr') oq = oq.map(([x0, y0]) => [2 * cx - x0, y0]);
    else if (corner === 'bl') oq = oq.map(([x0, y0]) => [x0, 2 * cy - y0]);
    const iq = insetQuad(oq, s);
    d = `${roundedQuadD(oq, [1.5 * s, 1.5 * s, 1.5 * s, 1.5 * s])} ${roundedQuadD([...iq].reverse(), [0.5 * s, 0.5 * s, 0.5 * s, 0.5 * s])}`;
  } else if (style === 'angled_leaf') {
    const k = 0.4 * s;
    const rOut = 1.45 * s;
    const rIn = Math.max(0.25 * s, 0.45 * s);
    let oq: Point2D[] = [
      [0.0, 0.0],
      [w, k],
      [w, w],
      [k, w],
    ];
    let iq = insetQuad(oq, s);
    if (corner === 'tr') {
      oq = oq.map(([x0, y0]) => [w - x0, y0]);
      iq = iq.map(([x0, y0]) => [w - x0, y0]);
    } else if (corner === 'bl') {
      oq = oq.map(([x0, y0]) => [x0, w - y0]);
      iq = iq.map(([x0, y0]) => [x0, w - y0]);
    }
    const oqAbs: Point2D[] = oq.map(([x0, y0]) => [px + x0, py + y0]);
    const iqAbs: Point2D[] = iq.map(([x0, y0]) => [px + x0, py + y0]);
    d = `${roundedQuadD(oqAbs, [0.0, rOut, 0.0, rOut])} ${roundedQuadD(iqAbs, [0.0, rIn, 0.0, rIn])}`;
  } else if (style === 'corner_brackets') {
    const ln = 2.5 * s;
    const tl = polyD([[px, py], [px + ln, py], [px + ln, py + s], [px + s, py + s], [px + s, py + ln], [px, py + ln]]);
    const tr = polyD([[px + w - ln, py], [px + w, py], [px + w, py + ln], [px + w - s, py + ln], [px + w - s, py + s], [px + w - ln, py + s]]);
    const br = polyD([[px + w - s, py + w - ln], [px + w, py + w - ln], [px + w, py + w], [px + w - ln, py + w], [px + w - ln, py + w - s], [px + w - s, py + w - s]]);
    const bl = polyD([[px, py + w - ln], [px + s, py + w - ln], [px + s, py + w - s], [px + ln, py + w - s], [px + ln, py + w], [px, py + w]]);
    return `<path d="${tl} ${tr} ${br} ${bl}" fill="${fillAttr}" fill-rule="nonzero"/>`;
  } else if (style === 'double_ring') {
    d = [
      circleD(cx, cy, 3.5 * s),
      circleD(cx, cy, 2.9 * s, true),
      circleD(cx, cy, 2.5 * s),
      circleD(cx, cy, 2.1 * s, true),
    ].join(' ');
  } else if (style === 'dotted_circle') {
    const dots: string[] = [];
    for (let i = 0; i < 12; i++) {
      const ang = (i * Math.PI) / 6;
      dots.push(circleD(cx + 3.0 * s * Math.cos(ang), cy + 3.0 * s * Math.sin(ang), 0.45 * s));
    }
    return `<path d="${dots.join(' ')}" fill="${fillAttr}" fill-rule="nonzero"/>`;
  } else {
    d = ringRadiiD(px, py, s, 0, 0, 0, 0);
  }

  return `<path d="${d}" fill="${fillAttr}" fill-rule="evenodd"/>`;
}

function eyeballCornersRectD(
  ebx: number,
  eby: number,
  s: number,
  r2: number,
  sharp: ReadonlySet<'TL' | 'TR' | 'BR' | 'BL'>
): string {
  const w = 3.0 * s;
  return roundedRectD(
    ebx,
    eby,
    w,
    w,
    sharp.has('TL') ? 0.0 : r2,
    sharp.has('TR') ? 0.0 : r2,
    sharp.has('BR') ? 0.0 : r2,
    sharp.has('BL') ? 0.0 : r2
  );
}

export function emitEyeballSvg(
  ebx: number,
  eby: number,
  s: number,
  style: string,
  fillPaint: string
): string {
  if (style === 'none') return '';
  const w = 3.0 * s;
  const cx = ebx + 1.5 * s;
  const cy = eby + 1.5 * s;
  const u = s / 10.0;
  const r2 = s >= 2 ? Math.trunc(s * 0.75) : 0.75 * s;
  const fillAttr = escapeXml(fillPaint);
  let rule: 'nonzero' | 'evenodd' = 'nonzero';
  let d = '';

  if (style === 'square') {
    d = rectD(ebx, eby, w, w);
  } else if (style === 'rounded') {
    d = roundedRectD(ebx, eby, w, w, r2, r2, r2, r2);
  } else if (style === 'squircle') {
    d = roundedRectD(ebx, eby, w, w, 1.2 * s, 1.2 * s, 1.2 * s, 1.2 * s);
  } else if (style === 'super_squircle') {
    d = roundedRectD(ebx, eby, w, w, 10.5 * u, 10.5 * u, 10.5 * u, 10.5 * u);
  } else if (style === 'circle') {
    d = circleD(cx, cy, 1.5 * s);
  } else if (style === 'diamond' || style === 'rhombus') {
    d = polyD([[cx, eby], [ebx + w, cy], [cx, eby + w], [ebx, cy]]);
  } else if (style === 'sheared') {
    const off = s * 0.5;
    d = polyD([[ebx + off, eby], [ebx + w, eby], [ebx + w - off, eby + w], [ebx, eby + w]]);
  } else if (style === 'hexagon') {
    const pts: Point2D[] = [];
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3 - Math.PI / 2;
      pts.push([cx + 1.5 * s * Math.cos(ang), cy + 1.5 * s * Math.sin(ang)]);
    }
    d = polyD(pts);
  } else if (style === 'precision_hex') {
    const pts: Point2D[] = [[7.5, 1], [22.5, 1], [30, 15], [22.5, 29], [7.5, 29], [0, 15]];
    d = polyD(pts.map(([x0, y0]) => [ebx + x0 * u, eby + y0 * u]));
  } else if (style === 'octagon' || style === 'emerald_cut') {
    const dd = style === 'octagon' ? s : 7.0 * u;
    d = polyD([
      [ebx + dd, eby],
      [ebx + w - dd, eby],
      [ebx + w, eby + dd],
      [ebx + w, eby + w - dd],
      [ebx + w - dd, eby + w],
      [ebx + dd, eby + w],
      [ebx, eby + w - dd],
      [ebx, eby + dd],
    ]);
  } else if (style === 'perfect_leaf' || style === 'perfect_leaf_tl' || style === 'perfect_leaf_br') {
    d = eyeballCornersRectD(ebx, eby, s, 1.5 * s, new Set(['TL', 'BR']));
  } else if (style === 'perfect_leaf_tr' || style === 'perfect_leaf_bl') {
    d = eyeballCornersRectD(ebx, eby, s, 1.5 * s, new Set(['TR', 'BL']));
  } else if (style === 'leaf') {
    d = eyeballCornersRectD(ebx, eby, s, r2, new Set(['TL', 'BR']));
  } else if (style === 'leaf_opposite') {
    d = eyeballCornersRectD(ebx, eby, s, r2, new Set(['TR', 'BL']));
  } else if (style === 'droplet' || style === 'droplet_br') {
    d = eyeballCornersRectD(ebx, eby, s, r2, new Set(['BR']));
  } else if (style === 'droplet_tl') {
    d = eyeballCornersRectD(ebx, eby, s, r2, new Set(['TL']));
  } else if (style === 'droplet_tr') {
    d = eyeballCornersRectD(ebx, eby, s, r2, new Set(['TR']));
  } else if (style === 'droplet_bl') {
    d = eyeballCornersRectD(ebx, eby, s, r2, new Set(['BL']));
  } else if (style === 'shield') {
    d = eyeballCornersRectD(ebx, eby, s, r2, new Set(['TL', 'TR']));
  } else if (style === 'shield_opposite') {
    d = eyeballCornersRectD(ebx, eby, s, r2, new Set(['BL', 'BR']));
  } else if (style === 'left_rounded') {
    d = eyeballCornersRectD(ebx, eby, s, r2, new Set(['TR', 'BR']));
  } else if (style === 'right_rounded') {
    d = eyeballCornersRectD(ebx, eby, s, r2, new Set(['TL', 'BL']));
  } else if (style === 'single_round') {
    d = eyeballCornersRectD(ebx, eby, s, 10.0 * u, new Set(['TL', 'TR', 'BR']));
  } else if (style === 'circuit_trace') {
    d = polyD([
      [ebx, eby],
      [ebx + 2 * s, eby],
      [ebx + w, eby + s],
      [ebx + w, eby + w],
      [ebx + s, eby + w],
      [ebx, eby + 2 * s],
    ]);
  } else if (style === 'gear') {
    const offsets: Point2D[] = [
      [-1.167, -1.646], [-1.167, -0.646], [-0.792, -0.646], [-0.771, -0.625],
      [-0.833, -0.562], [-0.833, -0.542], [-0.875, -0.5], [-1.812, -0.5],
      [-1.812, 0.5], [-0.875, 0.5], [-0.833, 0.542], [-0.833, 0.562],
      [-0.792, 0.604], [-0.812, 0.625], [-1.167, 0.625], [-1.167, 1.625],
      [-0.167, 1.625], [-0.167, 1.0], [-0.146, 0.979], [-0.125, 1.0],
      [0.125, 1.0], [0.146, 1.021], [0.146, 1.625], [1.146, 1.625],
      [1.146, 0.625], [0.812, 0.625], [0.792, 0.604], [0.833, 0.562],
      [0.833, 0.542], [0.875, 0.5], [1.792, 0.5], [1.792, -0.5],
      [0.875, -0.5], [0.833, -0.542], [0.833, -0.562], [0.771, -0.625],
      [0.792, -0.646], [1.146, -0.646], [1.146, -1.646], [0.146, -1.646],
      [0.146, -1.021], [0.125, -1.0], [-0.125, -1.0], [-0.146, -0.979],
      [-0.167, -1.0], [-0.167, -1.646],
    ];
    d = polyD(offsets.map(([dx, dy]) => [cx + dx * s, cy + dy * s]));
  } else if (style === 'fluted_bezel') {
    d = circleD(cx, cy, 1.5 * s);
  } else if (style === 'cushion_cut') {
    const pts: Point2D[] = [];
    const steps = 15;
    const ce = (p1: Point2D, p2: Point2D, bv: Point2D) => {
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        const bow = Math.sin(t * Math.PI) * 0.25 * s;
        pts.push([
          ebx + (p1[0] + t * (p2[0] - p1[0])) * s + bow * bv[0],
          eby + (p1[1] + t * (p2[1] - p1[1])) * s + bow * bv[1],
        ]);
      }
    };
    ce([0, 0], [3, 0], [0, -1]);
    ce([3, 0], [3, 3], [1, 0]);
    ce([3, 3], [0, 3], [0, 1]);
    ce([0, 3], [0, 0], [-1, 0]);
    d = polyD(pts);
  } else if (style === 'split_crosshairs') {
    const gap = 0.25 * s;
    const hw = 1.5 * s - gap;
    d = [
      rectD(ebx, eby, hw, hw),
      rectD(cx + gap, eby, hw, hw),
      rectD(ebx, cy + gap, hw, hw),
      rectD(cx + gap, cy + gap, hw, hw),
    ].join(' ');
  } else if (style === 'deckled') {
    const seed = fnv1aHash32(`${Math.trunc(ebx)}_${Math.trunc(eby)}_eyeball`) % 10000;
    const pts = generateDeckledRect(
      ebx + 0.3 * s,
      eby + 0.3 * s,
      ebx + 2.7 * s,
      eby + 2.7 * s,
      80,
      2,
      0.05 * s,
      10,
      0.02 * s,
      seed
    );
    d = polyD(pts);
  } else if (style === 'clover') {
    const cr = s * 0.5;
    d = [
      circleD(cx, cy - 0.7 * s, cr),
      circleD(cx, cy + 0.7 * s, cr),
      circleD(cx - 0.7 * s, cy, cr),
      circleD(cx + 0.7 * s, cy, cr),
      rectD(cx - 0.5 * s, cy - 0.5 * s, s, s),
    ].join(' ');
  } else if (style === 'heart') {
    const hr = 0.75 * s;
    d =
      `M${fmt(cx)},${fmt(eby + w)}` +
      `L${fmt(ebx)},${fmt(eby + hr)}` +
      `A${fmt(hr)},${fmt(hr)} 0 0 1 ${fmt(cx)},${fmt(eby + hr)}` +
      `A${fmt(hr)},${fmt(hr)} 0 0 1 ${fmt(ebx + w)},${fmt(eby + hr)}Z`;
  } else if (style === 'pinched_square') {
    const b = 1.2 * s;
    d =
      `M${fmt(ebx + b)},${fmt(eby)}H${fmt(ebx + w - b)}` +
      `A${fmt(b)},${fmt(b)} 0 0 0 ${fmt(ebx + w)},${fmt(eby + b)}` +
      `V${fmt(eby + w - b)}` +
      `A${fmt(b)},${fmt(b)} 0 0 0 ${fmt(ebx + w - b)},${fmt(eby + w)}` +
      `H${fmt(ebx + b)}` +
      `A${fmt(b)},${fmt(b)} 0 0 0 ${fmt(ebx)},${fmt(eby + w - b)}` +
      `V${fmt(eby + b)}` +
      `A${fmt(b)},${fmt(b)} 0 0 0 ${fmt(ebx + b)},${fmt(eby)}Z`;
  } else if (style === 'soccer_ball') {
    const core = circleD(cx, cy, 0.92 * s);
    const rIn = 1.0 * s;
    const rOut = 1.5 * s;
    const gap = (8.0 * Math.PI) / 180;
    const panels: string[] = [];
    for (let i = 0; i < 5; i++) {
      const a0 = i * ((2 * Math.PI) / 5) - Math.PI / 2 + Math.PI / 5 + gap * 0.5;
      const a1 = (i + 1) * ((2 * Math.PI) / 5) - Math.PI / 2 + Math.PI / 5 - gap * 0.5;
      const p1: Point2D = [cx + rOut * Math.cos(a0), cy + rOut * Math.sin(a0)];
      const p2: Point2D = [cx + rOut * Math.cos(a1), cy + rOut * Math.sin(a1)];
      const p3: Point2D = [cx + rIn * Math.cos(a1), cy + rIn * Math.sin(a1)];
      const p4: Point2D = [cx + rIn * Math.cos(a0), cy + rIn * Math.sin(a0)];
      panels.push(
        `M${fmt(p1[0])},${fmt(p1[1])}` +
          `A${fmt(rOut)},${fmt(rOut)} 0 0 1 ${fmt(p2[0])},${fmt(p2[1])}` +
          `L${fmt(p3[0])},${fmt(p3[1])}` +
          `A${fmt(rIn)},${fmt(rIn)} 0 0 0 ${fmt(p4[0])},${fmt(p4[1])}Z`
      );
    }
    d = `${core} ${panels.join(' ')}`;
  } else if (style === 'compass_rose') {
    const hub = circleD(cx, cy, 0.85 * s);
    const ro = 1.52 * s;
    const rm = 0.88 * s * 0.65;
    const star = polyD([
      [cx, cy - ro],
      [cx + rm, cy - rm],
      [cx + ro, cy],
      [cx + rm, cy + rm],
      [cx, cy + ro],
      [cx - rm, cy + rm],
      [cx - ro, cy],
      [cx - rm, cy - rm],
    ]);
    d = `${hub} ${star}`;
  } else if (style === 'dots_3x3') {
    const rd = 4.65 * u;
    const circles: string[] = [];
    for (const yu of [5.0, 15.0, 25.0]) {
      for (const xu of [5.0, 15.0, 25.0]) {
        circles.push(circleD(ebx + xu * u, eby + yu * u, rd));
      }
    }
    d = circles.join(' ');
  } else if (style === 'scooped_ticket') {
    const nr = 7.5 * u;
    const rc = 7.0 * u;
    d =
      `M${fmt(ebx + rc)},${fmt(eby)}H${fmt(ebx + 30 * u - nr)}` +
      `A${fmt(nr)},${fmt(nr)} 0 0 0 ${fmt(ebx + 30 * u)},${fmt(eby + nr)}` +
      `V${fmt(eby + 30 * u - rc)}Q${fmt(ebx + 30 * u)},${fmt(eby + 30 * u)} ${fmt(ebx + 30 * u - rc)},${fmt(eby + 30 * u)}` +
      `H${fmt(ebx + nr)}` +
      `A${fmt(nr)},${fmt(nr)} 0 0 0 ${fmt(ebx)},${fmt(eby + 30 * u - nr)}` +
      `V${fmt(eby + rc)}Q${fmt(ebx)},${fmt(eby)} ${fmt(ebx + rc)},${fmt(eby)}Z`;
  } else if (style === 'postage_stamp') {
    const steps = 8;
    const mn = 1.2;
    const mx = 28.8;
    const depth = 1.3;
    const step = (mx - mn) / steps;
    const pts: Point2D[] = [];
    for (let i = 0; i < steps; i++) {
      const x1 = mn + i * step;
      pts.push([ebx + x1 * u, eby + mn * u], [ebx + (x1 + step * 0.5) * u, eby + (mn - depth) * u]);
    }
    pts.push([ebx + mx * u, eby + mn * u]);
    for (let i = 0; i < steps; i++) {
      const y1 = mn + i * step;
      pts.push([ebx + (mx + depth) * u, eby + (y1 + step * 0.5) * u], [ebx + mx * u, eby + (y1 + step) * u]);
    }
    for (let i = 0; i < steps; i++) {
      const x1 = mx - i * step;
      pts.push([ebx + (x1 - step * 0.5) * u, eby + (mx + depth) * u], [ebx + (x1 - step) * u, eby + mx * u]);
    }
    for (let i = 0; i < steps; i++) {
      const y1 = mx - i * step;
      pts.push([ebx + (mn - depth) * u, eby + (y1 - step * 0.5) * u], [ebx + mn * u, eby + (y1 - step) * u]);
    }
    d = polyD(pts);
  } else if (style === 'brush_ink') {
    const raw: Point2D[] = [
      [0.5, 1.2], [5, 0], [9, 1.6], [14, 0.2], [19, 1.5], [24, 0], [29.4, 1],
      [28.6, 6], [30, 11], [28.5, 16], [29.8, 22], [28.8, 29.4], [24, 28.6], [19, 30],
      [13, 28.5], [7, 29.8], [0.6, 29], [1.4, 23], [0, 18], [1.5, 12], [0.2, 6],
    ];
    d = polyD(raw.map(([x0, y0]) => [ebx + x0 * u, eby + y0 * u]));
  } else if (style === 'cloud_scallop') {
    const rc = 5.5 * u;
    const parts = [rectD(ebx + 5.6 * u, eby + 5.6 * u, 18.8 * u, 18.8 * u)];
    for (const cyu of [5.6, 15.0, 24.4]) {
      for (const cxu of [5.6, 15.0, 24.4]) {
        parts.push(circleD(ebx + cxu * u, eby + cyu * u, rc));
      }
    }
    d = parts.join(' ');
  } else if (style === 'organic_fluid') {
    const raw: Point2D[] = [
      [9, 1], [16, 0.2], [22, 0.5], [26, 2], [28.8, 4.5], [29.8, 10], [30, 16], [29.5, 22],
      [27.5, 27], [23, 29.3], [20, 29.5], [1.5, 29.5], [0.6, 28.8], [1.0, 27], [2.2, 21],
      [2.0, 15], [0.8, 9], [0.5, 5.2], [3.5, 2.2],
    ];
    d = polyD(raw.map(([x0, y0]) => [ebx + x0 * u, eby + y0 * u]));
  } else if (style === 'perspective_skew') {
    const raw: Point2D[] = [[0, 0], [24, 2], [27.5, 2.8], [29.5, 5.2], [30, 9], [30, 30], [8, 30], [4.2, 29.4], [2.2, 27.2], [1.6, 23.5]];
    d = polyD(raw.map(([x0, y0]) => [ebx + x0 * u, eby + y0 * u]));
  } else if (style === 'diagonal_cut') {
    const raw: Point2D[] = [[0, 0], [14, 0], [30, 16], [30, 30], [16, 30], [0, 14]];
    d = polyD(raw.map(([x0, y0]) => [ebx + x0 * u, eby + y0 * u]));
  } else if (style === 'concave_star') {
    d =
      `M${fmt(ebx)},${fmt(eby)}` +
      `Q${fmt(ebx + 15 * u)},${fmt(eby + 4.2 * u)} ${fmt(ebx + 30 * u)},${fmt(eby)}` +
      `Q${fmt(ebx + 25.8 * u)},${fmt(eby + 15 * u)} ${fmt(ebx + 30 * u)},${fmt(eby + 30 * u)}` +
      `Q${fmt(ebx + 15 * u)},${fmt(eby + 25.8 * u)} ${fmt(ebx)},${fmt(eby + 30 * u)}` +
      `Q${fmt(ebx + 4.2 * u)},${fmt(eby + 15 * u)} ${fmt(ebx)},${fmt(eby)}Z`;
  } else if (style === 'mosaic_tiles') {
    const parts = [rectD(ebx + 7 * u, eby + 7 * u, 16 * u, 16 * u)];
    const tiles: ReadonlyArray<readonly [number, number, number]> = [
      [1.2, 1.2, -11], [10.8, 0.8, 8], [20.4, 1.4, -7],
      [0.8, 10.8, 10], [10.4, 10.4, 0], [20.2, 10.6, -12],
      [1.4, 20.2, -8], [10.6, 20.6, 7], [20.0, 20.0, 14],
    ];
    const half = 4.3 * u;
    for (const [tx, ty, deg] of tiles) {
      const tcx = ebx + (tx + 4.3) * u;
      const tcy = eby + (ty + 4.3) * u;
      const rad = (deg * Math.PI) / 180;
      const ca = Math.cos(rad);
      const sa = Math.sin(rad);
      parts.push(
        polyD(
          [
            [-half, -half],
            [half, -half],
            [half, half],
            [-half, half],
          ].map(([dx, dy]) => [tcx + dx * ca - dy * sa, tcy + dx * sa + dy * ca])
        )
      );
    }
    d = parts.join(' ');
  } else if (style === 'quatrefoil') {
    const rq = 9.2 * u;
    d = [
      [15.0, 9.2],
      [20.8, 15.0],
      [15.0, 20.8],
      [9.2, 15.0],
    ]
      .map(([cxu, cyu]) => circleD(ebx + cxu * u, eby + cyu * u, rq))
      .join(' ');
  } else if (style === 'art_deco_step') {
    const pts: Point2D[] = [[5, 0], [25, 0], [25, 5], [30, 5], [30, 25], [25, 25], [25, 30], [5, 30], [5, 25], [0, 25], [0, 5], [5, 5]];
    d = polyD(pts.map(([x0, y0]) => [ebx + x0 * u, eby + y0 * u]));
  } else if (style === 'wax_seal') {
    const parts = [circleD(cx, cy, 12.2 * u)];
    const rl = 3.5 * u;
    for (let i = 0; i < 12; i++) {
      const rad = (i * 30 * Math.PI) / 180;
      parts.push(circleD(cx + 11.4 * u * Math.cos(rad), cy + 11.4 * u * Math.sin(rad), rl));
    }
    d = parts.join(' ');
  } else if (style === 'microchip_cut') {
    const rc = 4.0 * u;
    d =
      `M${fmt(ebx + rc)},${fmt(eby)}H${fmt(ebx + 19 * u)}` +
      `L${fmt(ebx + 30 * u)},${fmt(eby + 11 * u)}` +
      `V${fmt(eby + 30 * u - rc)}Q${fmt(ebx + 30 * u)},${fmt(eby + 30 * u)} ${fmt(ebx + 30 * u - rc)},${fmt(eby + 30 * u)}` +
      `H${fmt(ebx + rc)}Q${fmt(ebx)},${fmt(eby + 30 * u)} ${fmt(ebx)},${fmt(eby + 30 * u - rc)}` +
      `V${fmt(eby + rc)}Q${fmt(ebx)},${fmt(eby)} ${fmt(ebx + rc)},${fmt(eby)}Z`;
  } else if (style === 'crest_shield') {
    const pts: Point2D[] = [[4, 0], [26, 0], [29, 1], [30, 4], [30, 17], [28.5, 23], [23.5, 27.2], [15, 30], [6.5, 27.2], [1.5, 23], [0, 17], [0, 4], [1, 1]];
    d = polyD(pts.map(([x0, y0]) => [ebx + x0 * u, eby + y0 * u]));
  } else if (style === 'swiss_plus' || style === 'plus') {
    if (style === 'plus') {
      d = `${rectD(ebx, eby + s, w, s)} ${rectD(ebx + s, eby, s, w)}`;
    } else {
      const rp = 4.0 * u;
      d = `${roundedRectD(ebx + 8 * u, eby, 14 * u, 30 * u, rp, rp, rp, rp)} ${roundedRectD(
        ebx,
        eby + 8 * u,
        30 * u,
        14 * u,
        rp,
        rp,
        rp,
        rp
      )}`;
    }
  } else if (style === 'star_8') {
    const r0 = 1.5 * u;
    const ca = Math.cos(Math.PI / 4);
    const sa = Math.sin(Math.PI / 4);
    const hf = 10.6 * u;
    const rot = polyD(
      [
        [-hf, -hf],
        [hf, -hf],
        [hf, hf],
        [-hf, hf],
      ].map(([dx, dy]) => [cx + dx * ca - dy * sa, cy + dx * sa + dy * ca])
    );
    d = `${roundedRectD(ebx + 4.4 * u, eby + 4.4 * u, 21.2 * u, 21.2 * u, r0, r0, r0, r0)} ${rot}`;
  } else if (style === 'arch_dome') {
    d =
      `M${fmt(ebx)},${fmt(eby + 15 * u)}` +
      `A${fmt(15 * u)},${fmt(15 * u)} 0 0 1 ${fmt(ebx + 30 * u)},${fmt(eby + 15 * u)}` +
      `V${fmt(eby + 27 * u)}Q${fmt(ebx + 30 * u)},${fmt(eby + 30 * u)} ${fmt(ebx + 27 * u)},${fmt(eby + 30 * u)}` +
      `H${fmt(ebx + 3 * u)}Q${fmt(ebx)},${fmt(eby + 30 * u)} ${fmt(ebx)},${fmt(eby + 27 * u)}Z`;
  } else if (style === 'notched_ring') {
    rule = 'evenodd';
    d = `${circleD(cx, cy, 1.5 * s)} ${circleD(cx, cy, 0.5 * s, true)}`;
  } else if (style === 'target_bullseye') {
    rule = 'evenodd';
    d = `${circleD(cx, cy, 1.5 * s)} ${circleD(cx, cy, 1.0 * s, true)} ${circleD(cx, cy, 0.5 * s)}`;
  } else if (style === 'corner_brackets') {
    const ln = s;
    d = [
      polyD([[ebx, eby], [ebx + ln, eby], [ebx + ln, eby + 0.4 * s], [ebx + 0.4 * s, eby + 0.4 * s], [ebx + 0.4 * s, eby + ln], [ebx, eby + ln]]),
      polyD([[ebx + w - ln, eby], [ebx + w, eby], [ebx + w, eby + ln], [ebx + w - 0.4 * s, eby + ln], [ebx + w - 0.4 * s, eby + 0.4 * s], [ebx + w - ln, eby + 0.4 * s]]),
      polyD([[ebx + w - 0.4 * s, eby + w - ln], [ebx + w, eby + w - ln], [ebx + w, eby + w], [ebx + w - ln, eby + w], [ebx + w - ln, eby + w - 0.4 * s], [ebx + w - 0.4 * s, eby + w - 0.4 * s]]),
      polyD([[ebx, eby + w - ln], [ebx + 0.4 * s, eby + w - ln], [ebx + 0.4 * s, eby + w - 0.4 * s], [ebx + ln, eby + w - 0.4 * s], [ebx + ln, eby + w], [ebx, eby + w]]),
    ].join(' ');
  } else {
    d = rectD(ebx, eby, w, w);
  }

  return `<path d="${d}" fill="${fillAttr}" fill-rule="${rule}"/>`;
}
