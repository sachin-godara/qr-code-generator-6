/**
 * Strict browser-native SVG sanitizer & normalizer for uploaded `data:image/svg+xml`
 * logos and preset SVG snippets. Mirrors backend `svg_sanitizer.py`.
 *
 * Uses `DOMParser` on the main thread (WorkerGlobalScope has no DOMParser), returning a
 * plain serializable `SanitizedSvgFragment` that can be safely transferred to Web Workers.
 */

import { escapeXml, fnv1aHash32 } from './svgGeometry';

export const MAX_SVG_BYTES = 256 * 1024;
export const MAX_SVG_NODES = 2000;
export const MAX_USE_COUNT = 20;

export class SvgSanitizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SvgSanitizationError';
  }
}

export interface SanitizedSvgFragment {
  vbX: number;
  vbY: number;
  vbW: number;
  vbH: number;
  defsMarkup: string;
  innerMarkup: string;
}

export interface SanitizeSvgOptions {
  prefix?: string;
  currentColor?: string;
  secondaryReplaceFrom?: string;
  secondaryReplaceTo?: string;
}

const CANONICAL_TAGS: Record<string, string> = {
  svg: 'svg',
  g: 'g',
  path: 'path',
  rect: 'rect',
  circle: 'circle',
  ellipse: 'ellipse',
  polygon: 'polygon',
  polyline: 'polyline',
  line: 'line',
  defs: 'defs',
  lineargradient: 'linearGradient',
  radialgradient: 'radialGradient',
  stop: 'stop',
  clippath: 'clipPath',
  use: 'use',
};

const STRIPPED_SUBTREES = new Set([
  'script',
  'foreignobject',
  'style',
  'iframe',
  'image',
  'a',
  'set',
  'animate',
  'animatetransform',
  'animatemotion',
  'animatecolor',
  'filter',
  'title',
  'desc',
  'metadata',
]);

const SAFE_STYLE_PROPS = new Set([
  'fill',
  'stroke',
  'opacity',
  'fill-opacity',
  'stroke-opacity',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'fill-rule',
  'clip-rule',
  'stop-color',
  'stop-opacity',
]);

const SAFE_ATTRS = new Set([
  'id',
  'd',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'width',
  'height',
  'points',
  'transform',
  'offset',
  'gradientunits',
  'gradienttransform',
  'spreadmethod',
  'clippathunits',
  'clip-path',
  'href',
  ...SAFE_STYLE_PROPS,
]);

const CANONICAL_ATTR_NAMES: Record<string, string> = {
  gradientunits: 'gradientUnits',
  gradienttransform: 'gradientTransform',
  spreadmethod: 'spreadMethod',
  clippathunits: 'clipPathUnits',
};

const URL_REF_RE = /^url\(\s*#([A-Za-z_][A-Za-z0-9_.:-]*)\s*\)$/;
const NUMERIC_OR_COLOR_RE = /^[#A-Za-z0-9_.,\s()/%+-]+$/;
const NUM_TOKEN = '[+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)(?:[eE][+-]?\\d+)?';
const TRANSFORM_RE = new RegExp(
  `^(?:\\s*(?:translate|scale|rotate|skewX|skewY|matrix)\\s*\\(\\s*${NUM_TOKEN}(?:[\\s,]+${NUM_TOKEN})*\\s*\\)\\s*)+$`
);
const VIEWBOX_NUM_RE = /[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/g;
const ID_TOKEN_RE = /^[A-Za-z_][A-Za-z0-9_.:-]*$/;
const DANGEROUS_TOKENS = ['javascript:', 'vbscript:', 'expression(', 'http:', 'https:', 'data:'];

function localName(tagName: string | undefined | null): string {
  if (!tagName || typeof tagName !== 'string') return '';
  if (tagName.includes(':')) {
    return tagName.split(':').pop() || '';
  }
  return tagName;
}

export function isSvgDataUrl(raw: unknown): raw is string {
  return typeof raw === 'string' && raw.trim().toLowerCase().startsWith('data:image/svg+xml');
}

export function decodeSvgInput(rawSvg: string): string {
  if (!rawSvg || typeof rawSvg !== 'string' || !rawSvg.trim()) {
    throw new SvgSanitizationError('Empty SVG payload');
  }
  const text = rawSvg.trim();
  let decodedStr: string;

  if (text.toLowerCase().startsWith('data:')) {
    const commaIdx = text.indexOf(',');
    if (commaIdx === -1) {
      throw new SvgSanitizationError('Malformed SVG data URI');
    }
    const header = text.slice(0, commaIdx);
    const body = text.slice(commaIdx + 1);
    const meta = header.slice(5).toLowerCase();
    const mime = meta.split(';', 1)[0].trim();
    if (mime !== 'image/svg+xml') {
      throw new SvgSanitizationError(`Unsupported SVG data URI mime type: ${mime}`);
    }
    if (meta.includes(';base64')) {
      if (body.length > Math.floor(MAX_SVG_BYTES * 1.45)) {
        throw new SvgSanitizationError('Base64 SVG payload exceeds 256 KB limit');
      }
      try {
        const bin = atob(body.replace(/\s+/g, ''));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) {
          bytes[i] = bin.charCodeAt(i);
        }
        decodedStr = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      } catch (err) {
        throw new SvgSanitizationError('Invalid base64 SVG payload');
      }
    } else {
      try {
        decodedStr = decodeURIComponent(body);
      } catch {
        decodedStr = body;
      }
    }
  } else {
    decodedStr = text;
  }

  const byteLen = new TextEncoder().encode(decodedStr).length;
  if (byteLen > MAX_SVG_BYTES) {
    throw new SvgSanitizationError('Decoded SVG payload exceeds 256 KB limit');
  }
  return decodedStr;
}

function parseViewBox(root: Element): [number, number, number, number] {
  const vb = root.getAttribute('viewBox') || root.getAttribute('viewbox');
  if (vb) {
    const matches = vb.match(VIEWBOX_NUM_RE);
    if (matches && matches.length === 4) {
      const nums = matches.map(Number);
      if (nums.every(Number.isFinite) && nums[2] > 0 && nums[3] > 0) {
        return [nums[0], nums[1], nums[2], nums[3]];
      }
    }
  }

  const readDim = (key: string, fallback: number): number => {
    const raw = (root.getAttribute(key) || '').trim();
    const m = raw.match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(?:px)?$/);
    if (m) {
      const val = Number(m[1]);
      if (Number.isFinite(val) && val > 0) return val;
    }
    return fallback;
  };

  return [0, 0, readDim('width', 64), readDim('height', 64)];
}

function rewritePaintOrRef(
  val: string,
  prefix: string,
  propName: string,
  currentColor?: string
): string | null {
  const v = val.trim();
  if (!v) return null;
  const low = v.toLowerCase();
  if (DANGEROUS_TOKENS.some((bad) => low.includes(bad))) {
    return null;
  }

  const mUrl = v.match(URL_REF_RE);
  if (mUrl) {
    return `url(#${prefix}${mUrl[1]})`;
  }
  if (low.includes('url(')) {
    return null;
  }

  if ((propName === 'fill' || propName === 'stroke' || propName === 'stop-color') && low === 'currentcolor' && currentColor) {
    return currentColor;
  }

  if (!NUMERIC_OR_COLOR_RE.test(v)) {
    return null;
  }
  return v;
}

function decomposeInlineStyle(styleVal: string): Record<string, string> {
  const parsed: Record<string, string> = {};
  for (const decl of styleVal.split(';')) {
    const colon = decl.indexOf(':');
    if (colon === -1) continue;
    const prop = decl.slice(0, colon).trim().toLowerCase();
    const val = decl.slice(colon + 1).trim();
    if (SAFE_STYLE_PROPS.has(prop) && val) {
      parsed[prop] = val;
    }
  }
  return parsed;
}

function subtreeHasUse(elem: Element, visited = new Set<Element>()): boolean {
  if (visited.has(elem)) return true;
  visited.add(elem);
  if (localName(elem.tagName).toLowerCase() === 'use') return true;
  for (let i = 0; i < elem.children.length; i++) {
    if (subtreeHasUse(elem.children[i], visited)) return true;
  }
  return false;
}

/**
 * Parses, security-sanitizes, namespaces, and normalizes an untrusted SVG document into
 * `<defs>` markup and inner vector geometry markup.
 */
export function sanitizeSvgFragment(
  rawSvg: string,
  options: SanitizeSvgOptions = {}
): SanitizedSvgFragment {
  if (typeof DOMParser === 'undefined') {
    throw new SvgSanitizationError('DOMParser is required for SVG sanitization');
  }

  const decoded = decodeSvgInput(rawSvg);
  const doc = new DOMParser().parseFromString(decoded, 'image/svg+xml');
  const parserError = doc.getElementsByTagName('parsererror');
  if (parserError && parserError.length > 0) {
    throw new SvgSanitizationError('Invalid or malformed XML/SVG payload');
  }

  const root = doc.documentElement;
  if (!root || localName(root.tagName).toLowerCase() !== 'svg') {
    throw new SvgSanitizationError('Root XML tag must be <svg>');
  }

  const prefix = options.prefix ?? `u_${fnv1aHash32(decoded).toString(16).padStart(8, '0')}_`;
  const { currentColor, secondaryReplaceFrom, secondaryReplaceTo } = options;

  // Pass 1: Node cap, <use> cap, ID collection, and nested-<use> bomb check
  const idMap = new Map<string, Element>();
  const useElements: Element[] = [];
  let totalNodes = 0;

  const walkCount = (el: Element) => {
    totalNodes += 1;
    if (totalNodes > MAX_SVG_NODES) {
      throw new SvgSanitizationError(`SVG exceeds max node limit (${MAX_SVG_NODES})`);
    }
    const lname = localName(el.tagName).toLowerCase();
    if (STRIPPED_SUBTREES.has(lname)) return;

    const elemId = el.getAttribute('id');
    if (elemId && ID_TOKEN_RE.test(elemId)) {
      idMap.set(elemId, el);
    }
    if (lname === 'use') {
      useElements.push(el);
      if (useElements.length > MAX_USE_COUNT) {
        throw new SvgSanitizationError(`SVG exceeds max <use> count (${MAX_USE_COUNT})`);
      }
    }
    for (let i = 0; i < el.children.length; i++) {
      walkCount(el.children[i]);
    }
  };
  walkCount(root);

  for (const uElem of useElements) {
    let rawHref = '';
    for (let i = 0; i < uElem.attributes.length; i++) {
      const attr = uElem.attributes[i];
      if (localName(attr.name).toLowerCase() === 'href') {
        rawHref = attr.value.trim();
        break;
      }
    }
    if (!rawHref.startsWith('#')) {
      throw new SvgSanitizationError('External or malformed <use> href rejected');
    }
    const targetNode = idMap.get(rawHref.slice(1));
    if (targetNode && subtreeHasUse(targetNode)) {
      throw new SvgSanitizationError('Nested <use> expansion chain rejected');
    }
  }

  const [vbX, vbY, vbW, vbH] = parseViewBox(root);
  const defsParts: string[] = [];
  const innerParts: string[] = [];

  const emitElement = (elem: Element): string => {
    const rawLocal = localName(elem.tagName).toLowerCase();
    if (STRIPPED_SUBTREES.has(rawLocal)) return '';
    const canonical = CANONICAL_TAGS[rawLocal];
    if (!canonical) return '';

    const attrsOut: Record<string, string> = {};

    const styleRaw = elem.getAttribute('style');
    if (styleRaw) {
      for (const [sprop, sval] of Object.entries(decomposeInlineStyle(styleRaw))) {
        const rewritten = rewritePaintOrRef(sval, prefix, sprop, currentColor);
        if (rewritten !== null) {
          attrsOut[sprop] = rewritten;
        }
      }
    }

    for (let i = 0; i < elem.attributes.length; i++) {
      const attr = elem.attributes[i];
      const aname = localName(attr.name).toLowerCase();
      if (aname === 'style' || aname.startsWith('on')) continue;
      if (!SAFE_ATTRS.has(aname)) continue;

      let val = attr.value.trim();
      const low = val.toLowerCase();

      if (aname === 'id') {
        if (ID_TOKEN_RE.test(val)) {
          attrsOut.id = `${prefix}${val}`;
        }
      } else if (aname === 'href') {
        if (val.startsWith('#') && ID_TOKEN_RE.test(val.slice(1))) {
          attrsOut.href = `#${prefix}${val.slice(1)}`;
        }
      } else if (aname === 'clip-path') {
        const rewritten = rewritePaintOrRef(val, prefix, aname, currentColor);
        if (rewritten) attrsOut['clip-path'] = rewritten;
      } else if (SAFE_STYLE_PROPS.has(aname)) {
        if (secondaryReplaceFrom && secondaryReplaceTo && low === secondaryReplaceFrom.toLowerCase()) {
          val = secondaryReplaceTo;
        }
        const rewritten = rewritePaintOrRef(val, prefix, aname, currentColor);
        if (rewritten !== null) {
          attrsOut[aname] = rewritten;
        }
      } else if (aname === 'transform') {
        if (TRANSFORM_RE.test(val)) attrsOut.transform = val;
      } else if (aname === 'gradienttransform') {
        if (TRANSFORM_RE.test(val)) attrsOut.gradientTransform = val;
      } else {
        if (DANGEROUS_TOKENS.some((bad) => low.includes(bad))) continue;
        if (NUMERIC_OR_COLOR_RE.test(val)) {
          const outKey = CANONICAL_ATTR_NAMES[aname] || aname;
          attrsOut[outKey] = val;
        }
      }
    }

    const attrStr = Object.entries(attrsOut)
      .map(([k, v]) => ` ${k}="${escapeXml(v)}"`)
      .join('');

    let childrenMarkup = '';
    for (let i = 0; i < elem.children.length; i++) {
      childrenMarkup += emitElement(elem.children[i]);
    }
    if (childrenMarkup) {
      return `<${canonical}${attrStr}>${childrenMarkup}</${canonical}>`;
    }
    return `<${canonical}${attrStr}/>`;
  };

  for (let i = 0; i < root.children.length; i++) {
    const child = root.children[i];
    const childLocal = localName(child.tagName).toLowerCase();
    if (STRIPPED_SUBTREES.has(childLocal)) continue;
    if (childLocal === 'defs') {
      for (let j = 0; j < child.children.length; j++) {
        const emitted = emitElement(child.children[j]);
        if (emitted) defsParts.push(emitted);
      }
    } else {
      const emitted = emitElement(child);
      if (emitted) innerParts.push(emitted);
    }
  }

  const collectRootPresentationAttrs = (): string => {
    const rootAttrs: Record<string, string> = {};
    const styleRaw = root.getAttribute('style');
    if (styleRaw) {
      for (const [sprop, sval] of Object.entries(decomposeInlineStyle(styleRaw))) {
        if (sprop === 'stop-color' || sprop === 'stop-opacity') continue;
        const rewritten = rewritePaintOrRef(sval, prefix, sprop, currentColor);
        if (rewritten !== null) {
          rootAttrs[sprop] = rewritten;
        }
      }
    }
    for (let i = 0; i < root.attributes.length; i++) {
      const attr = root.attributes[i];
      const aname = localName(attr.name).toLowerCase();
      if (!SAFE_STYLE_PROPS.has(aname) || aname === 'stop-color' || aname === 'stop-opacity') continue;
      let val = attr.value.trim();
      if (secondaryReplaceFrom && secondaryReplaceTo && val.toLowerCase() === secondaryReplaceFrom.toLowerCase()) {
        val = secondaryReplaceTo;
      }
      const rewritten = rewritePaintOrRef(val, prefix, aname, currentColor);
      if (rewritten !== null) {
        rootAttrs[aname] = rewritten;
      }
    }
    return Object.entries(rootAttrs)
      .map(([k, v]) => ` ${k}="${escapeXml(v)}"`)
      .join('');
  };

  const rootPresAttrs = collectRootPresentationAttrs();
  const joinedInner = innerParts.join('');
  const innerMarkup = rootPresAttrs && joinedInner ? `<g${rootPresAttrs}>${joinedInner}</g>` : joinedInner;

  return {
    vbX,
    vbY,
    vbW,
    vbH,
    defsMarkup: defsParts.join(''),
    innerMarkup,
  };
}
