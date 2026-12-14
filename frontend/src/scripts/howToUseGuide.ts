import type {
  AnatomyItem,
  PrintMediumKey,
  PrintMediumSpec,
  ScanTabKey,
  ScannabilityScenario,
  SymptomKey,
  TroubleshootSymptom,
} from '../data/howToUseContent';

export interface HowToUseClientPayload {
  copiedLabel: string;
  anatomy: {
    quietZoneTickLabel: string;
    showAllLabel: string;
    allRegionsTitle: string;
    allRegionsSpec: string;
    allRegionsDesc: string;
    allRegionsMatReadout: string;
    items: AnatomyItem[];
  };
  scannability: {
    tabs: Array<{
      key: ScanTabKey;
      label: string;
      scenarios: ScannabilityScenario[];
    }>;
  };
  printSizing: {
    densityShortLabel: string;
    densityDenseLabel: string;
    unitCmLabel: string;
    unitInLabel: string;
    unitMetersSuffix: string;
    unitFeetSuffix: string;
    decimalSeparator?: '.' | ',';
    copySpecLabel: string;
    ruleNoteDefault: string;
    ruleNoteDense: string;
    vectorOnlyLabel: string;
    vectorOnlyCopyLabel: string;
    quietZoneCopyToken: string;
    minPrefix: string;
    scanDistanceCopySuffix: string;
    mediums: PrintMediumSpec[];
  };
  formats: {
    edgeCheck: {
      svgCaption8x: string;
      pngCaption8x: string;
      caption1x: string;
    };
  };
  troubleshoot: {
    symptoms: TroubleshootSymptom[];
    checkedCountSuffix: string;
    readyForPressLabel: string;
  };
}

export interface ComputedPrintMetrics {
  effSizeCm: number;
  dimLabel: string;
  sizeStr: string;
  distStr: string;
  pngStr: string;
  ruleNote: string;
  summary: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function computeScrollSpyThreshold(viewportWidth: number, viewportHeight: number): number {
  return Math.max(
    viewportWidth >= 1024 ? 220 : 200,
    Math.round(viewportHeight * 0.42)
  );
}

/**
 * Deterministic QR matrix generator used for interactive anatomy and scannability diagrams.
 * Supports Version 1 (21x21), Version 2 (25x25), Version 3 (29x29), Version 4 (33x33), Version 6 (41x41).
 */
export function createQRMatrix(
  N: number,
  seed: number,
  clearRadius = 0,
  density = 0.45
): number[][] {
  const grid = Array.from({ length: N }, () => Array<number>(N).fill(0));
  const reserved = Array.from({ length: N }, () => Array<boolean>(N).fill(false));

  const markRect = (r0: number, c0: number, h: number, w: number) => {
    for (let r = r0; r < r0 + h; r++) {
      for (let c = c0; c < c0 + w; c++) {
        if (r >= 0 && r < N && c >= 0 && c < N) reserved[r][c] = true;
      }
    }
  };

  // Reserve 7x7 corner finders + 1-module separators
  markRect(0, 0, 8, 8);
  markRect(0, N - 8, 8, 8);
  markRect(N - 8, 0, 8, 8);

  // Reserve 5x5 alignment pattern zone (drawn separately in SVG)
  if (N === 25) markRect(16, 16, 5, 5);
  if (N === 29) markRect(20, 20, 5, 5);
  if (N === 33) markRect(24, 24, 5, 5);
  if (N === 41) markRect(32, 32, 5, 5);

  // Timing patterns along row 6 and col 6
  for (let i = 8; i < N - 8; i++) {
    reserved[6][i] = true;
    grid[6][i] = i % 2 === 0 ? 1 : 0;
    reserved[i][6] = true;
    grid[i][6] = i % 2 === 0 ? 1 : 0;
  }

  // Optional cleared center window for logo safe zone
  const mid = Math.floor(N / 2);
  if (clearRadius > 0) {
    for (let r = mid - clearRadius; r <= mid + clearRadius; r++) {
      for (let c = mid - clearRadius; c <= mid + clearRadius; c++) {
        if (r >= 0 && r < N && c >= 0 && c < N) {
          reserved[r][c] = true;
          grid[r][c] = 0;
        }
      }
    }
  }

  // Deterministic pseudo-random data modules
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (reserved[r][c]) continue;
      const h = Math.abs(Math.sin(r * 12.9898 + c * 78.233 + seed * 43.17) * 43758.5453);
      grid[r][c] = h - Math.floor(h) > density ? 1 : 0;
    }
  }

  return grid;
}

/**
 * Computes physical QR dimensions, scan distance, and 300 DPI pixel floor.
 */
export function computePrintMetrics(
  medium: PrintMediumSpec,
  density: 'short' | 'dense',
  unit: 'cm' | 'in',
  labels: HowToUseClientPayload['printSizing']
): ComputedPrintMetrics {
  const effSizeCm =
    density === 'dense' ? Math.ceil(medium.sizeCm * 1.25 * 2) / 2 : medium.sizeCm;
  const sizeIn = effSizeCm / 2.54;
  const distFt = medium.distCm / 30.48;
  const distIn = medium.distCm / 2.54;

  const sep = labels.decimalSeparator === ',' ? ',' : '.';
  const fmtNum = (val: number, decimals: number) =>
    sep === ',' ? val.toFixed(decimals).replace('.', ',') : val.toFixed(decimals);

  const dimLabel =
    unit === 'cm'
      ? `${fmtNum(effSizeCm, 1)} ${labels.unitCmLabel}`
      : `${fmtNum(sizeIn, 2)} ${labels.unitInLabel}`;
  const sizeStr =
    unit === 'cm'
      ? `${fmtNum(effSizeCm, 1)} × ${fmtNum(effSizeCm, 1)} ${labels.unitCmLabel}`
      : `${fmtNum(sizeIn, 2)} × ${fmtNum(sizeIn, 2)} ${labels.unitInLabel}`;
  const distStr =
    unit === 'cm'
      ? medium.distCm >= 100
        ? `${fmtNum(medium.distCm / 100, 1)} ${labels.unitMetersSuffix}`
        : `${medium.distCm} ${labels.unitCmLabel}`
      : medium.distCm >= 100
      ? `${fmtNum(distFt, 1)} ${labels.unitFeetSuffix}`
      : `${Math.round(distIn)} ${labels.unitInLabel}`;

  const minPx = Math.ceil(((effSizeCm / 2.54) * 300) / 10) * 10;
  const pngStr = medium.vectorOnly ? labels.vectorOnlyLabel : `≥ ${minPx} × ${minPx} px`;

  const densityLabel =
    density === 'dense' ? labels.densityDenseLabel : labels.densityShortLabel;
  const pngSpecCopy = medium.vectorOnly ? labels.vectorOnlyCopyLabel : `${pngStr} @ 300 DPI`;
  const summary = `${medium.label} (${densityLabel}): ${labels.minPrefix} ${sizeStr} (${distStr} ${labels.scanDistanceCopySuffix}) · ${pngSpecCopy} · ${labels.quietZoneCopyToken} · ${medium.exportFmt} · ${medium.ec}`;

  return {
    effSizeCm,
    dimLabel,
    sizeStr,
    distStr,
    pngStr,
    ruleNote: density === 'dense' ? labels.ruleNoteDense : labels.ruleNoteDefault,
    summary,
  };
}

function copyTextFallback(text: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return copyTextFallback(text);
    }
  }
  return copyTextFallback(text);
}

const STATUS_DOT_CLASS: Record<ScannabilityScenario['status'], string> = {
  pass: 'htu-bg-pass',
  risk: 'htu-bg-risk',
  fail: 'htu-bg-fail',
};

const dimLine = (x1: number, x2: number, y: number, label: string, textY: number) => `
  <line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#71717A" stroke-width="1" />
  <line x1="${x1}" y1="${y - 3}" x2="${x1}" y2="${y + 3}" stroke="#71717A" stroke-width="1" />
  <line x1="${x2}" y1="${y - 3}" x2="${x2}" y2="${y + 3}" stroke="#71717A" stroke-width="1" />
  <text x="${(x1 + x2) / 2}" y="${textY}" text-anchor="middle" fill="#09090B" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="500">${escapeHtml(label)}</text>
`;

function drawPrintMediumDiagram(key: PrintMediumKey, dimLabel: string): string {
  switch (key) {
    case 'card':
      return `
        <rect x="46" y="28" width="188" height="112" rx="6" fill="#FFFFFF" stroke="#09090B" stroke-width="1.25" />
        <line x1="66" y1="56" x2="128" y2="56" stroke="#09090B" stroke-width="2" />
        <line x1="66" y1="68" x2="112" y2="68" stroke="#D4D4D8" stroke-width="1.5" />
        <line x1="66" y1="114" x2="120" y2="114" stroke="#E4E4E7" stroke-width="1.5" />
        <rect x="172" y="78" width="42" height="42" rx="2" fill="#09090B" />
        <rect x="176" y="82" width="10" height="10" fill="none" stroke="#FFFFFF" stroke-width="2" />
        <rect x="200" y="82" width="10" height="10" fill="none" stroke="#FFFFFF" stroke-width="2" />
        <rect x="176" y="106" width="10" height="10" fill="none" stroke="#FFFFFF" stroke-width="2" />
        ${dimLine(172, 214, 152, dimLabel, 170)}
      `;
    case 'tent':
      return `
        <path d="M90 18 H190 L204 140 H76 Z" fill="#FFFFFF" stroke="#09090B" stroke-width="1.25" stroke-linejoin="round" />
        <line x1="108" y1="38" x2="172" y2="38" stroke="#09090B" stroke-width="2" />
        <rect x="114" y="54" width="52" height="52" rx="2" fill="#09090B" />
        <rect x="119" y="59" width="12" height="12" fill="none" stroke="#FFFFFF" stroke-width="2.2" />
        <rect x="149" y="59" width="12" height="12" fill="none" stroke="#FFFFFF" stroke-width="2.2" />
        <rect x="119" y="89" width="12" height="12" fill="none" stroke="#FFFFFF" stroke-width="2.2" />
        ${dimLine(114, 166, 152, dimLabel, 170)}
      `;
    case 'flyer':
      return `
        <rect x="86" y="14" width="108" height="126" rx="4" fill="#FFFFFF" stroke="#09090B" stroke-width="1.25" />
        <line x1="102" y1="30" x2="166" y2="30" stroke="#09090B" stroke-width="2" />
        <line x1="102" y1="42" x2="178" y2="42" stroke="#D4D4D8" stroke-width="1.5" />
        <line x1="102" y1="52" x2="156" y2="52" stroke="#E4E4E7" stroke-width="1.5" />
        <rect x="112" y="68" width="56" height="56" rx="2" fill="#09090B" />
        <rect x="118" y="74" width="13" height="13" fill="none" stroke="#FFFFFF" stroke-width="2.2" />
        <rect x="149" y="74" width="13" height="13" fill="none" stroke="#FFFFFF" stroke-width="2.2" />
        <rect x="118" y="105" width="13" height="13" fill="none" stroke="#FFFFFF" stroke-width="2.2" />
        ${dimLine(112, 168, 152, dimLabel, 170)}
      `;
    case 'window':
      return `
        <rect x="52" y="14" width="176" height="126" rx="3" fill="#FFFFFF" stroke="#09090B" stroke-width="1.25" />
        <line x1="52" y1="30" x2="228" y2="30" stroke="#E4E4E7" stroke-width="1" />
        <rect x="106" y="44" width="68" height="68" rx="2" fill="#09090B" />
        <rect x="113" y="51" width="15" height="15" fill="none" stroke="#FFFFFF" stroke-width="2.5" />
        <rect x="152" y="51" width="15" height="15" fill="none" stroke="#FFFFFF" stroke-width="2.5" />
        <rect x="113" y="90" width="15" height="15" fill="none" stroke="#FFFFFF" stroke-width="2.5" />
        ${dimLine(106, 174, 152, dimLabel, 170)}
      `;
    case 'banner':
      return `
        <rect x="24" y="40" width="232" height="90" rx="3" fill="#FFFFFF" stroke="#09090B" stroke-width="1.25" />
        <circle cx="34" cy="50" r="2.5" fill="#D4D4D8" />
        <circle cx="246" cy="50" r="2.5" fill="#D4D4D8" />
        <circle cx="34" cy="120" r="2.5" fill="#D4D4D8" />
        <circle cx="246" cy="120" r="2.5" fill="#D4D4D8" />
        <line x1="48" y1="70" x2="148" y2="70" stroke="#09090B" stroke-width="2.5" />
        <line x1="48" y1="86" x2="124" y2="86" stroke="#D4D4D8" stroke-width="1.8" />
        <rect x="174" y="54" width="60" height="60" rx="2" fill="#09090B" />
        <rect x="180" y="60" width="13" height="13" fill="none" stroke="#FFFFFF" stroke-width="2.2" />
        <rect x="215" y="60" width="13" height="13" fill="none" stroke="#FFFFFF" stroke-width="2.2" />
        <rect x="180" y="95" width="13" height="13" fill="none" stroke="#FFFFFF" stroke-width="2.2" />
        ${dimLine(174, 234, 146, dimLabel, 164)}
      `;
  }
}

export function initHowToUseGuide(): void {
  const root = document.getElementById('htu-guide-root');
  const dataEl = document.getElementById('htu-guide-data');
  if (!root || !dataEl || root.dataset.htuInitialized === 'true') return;
  root.dataset.htuInitialized = 'true';

  let payload: HowToUseClientPayload;
  try {
    payload = JSON.parse(dataEl.textContent || '{}') as HowToUseClientPayload;
  } catch {
    return;
  }

  const supportsFineHover = () =>
    Boolean(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  // ---------------------------------------------------------------------------
  // 1. SECTION 01: INTERACTIVE QR ANATOMY
  // ---------------------------------------------------------------------------
  let pinnedAnatomy: AnatomyItem['id'] | null = 'quiet-zone';
  let hoveredAnatomy: AnatomyItem['id'] | null = null;
  const anatomyGrid = createQRMatrix(25, 101, 2);

  function updateAnatomyView() {
    const id = hoveredAnatomy || pinnedAnatomy;
    const svg = document.getElementById('anatomy-svg');
    const resetBtn = document.getElementById('anatomy-reset-btn');
    const capTitle = document.getElementById('anatomy-cap-title');
    const capSpec = document.getElementById('anatomy-cap-spec');
    const capDesc = document.getElementById('anatomy-cap-desc');
    const matReadout = document.getElementById('anatomy-mat-readout');

    if (resetBtn) resetBtn.classList.toggle('invisible', !id);

    const dimOpacity = id === 'quiet-zone' ? '0.28' : '0.15';
    svg?.querySelectorAll<SVGGElement>('.anat-group').forEach((g) => {
      const partId = g.getAttribute('data-anat');
      g.style.opacity = !id ? '1' : partId === id ? '1' : dimOpacity;
    });

    const qzBand = document.getElementById('qz-band');
    const qzOuter = document.getElementById('qz-dash-outer');
    const qzInner = document.getElementById('qz-dash-inner');
    const qzTick = document.getElementById('qz-tick');
    const lzDash = document.getElementById('lz-dash');
    const alignFrame = document.getElementById('align-frame');

    if (qzBand && qzOuter && qzInner && qzTick) {
      const isQZ = id === 'quiet-zone';
      qzBand.setAttribute('opacity', isQZ ? '0.065' : '0');
      qzOuter.setAttribute('opacity', isQZ ? '0.8' : '0.18');
      qzInner.setAttribute('opacity', isQZ ? '0.6' : '0.16');
      qzTick.setAttribute('opacity', isQZ ? '1' : '0');
    }
    if (lzDash) lzDash.setAttribute('opacity', id === 'logo-zone' ? '1' : '0.45');
    if (alignFrame) alignFrame.setAttribute('opacity', id === 'alignment' ? '0.85' : '0');

    root?.querySelectorAll<HTMLButtonElement>('[data-anat-row]').forEach((btn) => {
      const rowId = btn.getAttribute('data-anat-row');
      btn.classList.toggle('is-active', rowId === id);
      btn.setAttribute('aria-pressed', String(rowId === pinnedAnatomy));
    });

    const item = payload.anatomy.items.find((i) => i.id === id);
    if (item && capTitle && capSpec && capDesc) {
      capTitle.textContent = item.title;
      capSpec.textContent = item.spec;
      capDesc.textContent = item.desc;
      if (matReadout) matReadout.textContent = `${item.title} · ${item.spec}`;
    } else if (capTitle && capSpec && capDesc) {
      capTitle.textContent = payload.anatomy.allRegionsTitle;
      capSpec.textContent = payload.anatomy.allRegionsSpec;
      capDesc.textContent = payload.anatomy.allRegionsDesc;
      if (matReadout) matReadout.textContent = payload.anatomy.allRegionsMatReadout;
    }
  }

  function buildAnatomySVG() {
    const svg = document.getElementById('anatomy-svg');
    if (!svg) return;
    const cell = 10;
    const pad = 40;
    const ink = '#09090B';

    const frameRect = (ox: number, oy: number) =>
      `<rect x="${ox + 5}" y="${oy + 5}" width="60" height="60" rx="5" fill="transparent" stroke="${ink}" stroke-width="10" />`;
    const ballRect = (ox: number, oy: number) =>
      `<rect x="${ox + 20}" y="${oy + 20}" width="30" height="30" rx="3" fill="${ink}" />`;

    let dataDots = '';
    for (let r = 0; r < 25; r++) {
      for (let c = 0; c < 25; c++) {
        if (!anatomyGrid[r][c]) continue;
        dataDots += `<rect x="${pad + c * cell + 1}" y="${pad + r * cell + 1}" width="8" height="8" rx="1.6" fill="${ink}" />`;
      }
    }

    const ax = pad + 16 * cell;
    const ay = pad + 16 * cell;

    svg.innerHTML = `
      <g class="anat-group" data-anat="quiet-zone">
        <rect x="0" y="0" width="330" height="330" fill="transparent" />
        <path id="qz-band" d="M0 0 H330 V330 H0 Z M40 40 V290 H290 V40 Z" fill-rule="evenodd" fill="${ink}" opacity="0"
          style="transition: opacity 200ms cubic-bezier(0.2, 0, 0, 1)" />
        <rect id="qz-dash-outer" x="2" y="2" width="326" height="326" rx="3" fill="none" stroke="${ink}" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.18"
          style="transition: opacity 200ms cubic-bezier(0.2, 0, 0, 1)" />
        <rect id="qz-dash-inner" x="${pad}" y="${pad}" width="250" height="250" fill="none" stroke="${ink}" stroke-width="1" stroke-dasharray="3 3" opacity="0.16"
          style="transition: opacity 200ms cubic-bezier(0.2, 0, 0, 1)" />
        <g id="qz-tick" opacity="0" style="transition: opacity 200ms cubic-bezier(0.2, 0, 0, 1)">
          <line x1="150" y1="4" x2="150" y2="38" stroke="${ink}" stroke-width="1.15" />
          <line x1="146" y1="4" x2="154" y2="4" stroke="${ink}" stroke-width="1.15" />
          <line x1="146" y1="38" x2="154" y2="38" stroke="${ink}" stroke-width="1.15" />
          <text x="159" y="24.5" fill="${ink}" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="500">${escapeHtml(payload.anatomy.quietZoneTickLabel)}</text>
        </g>
      </g>
      <g class="anat-group" data-anat="data-modules">
        <rect x="${pad}" y="${pad}" width="250" height="250" fill="transparent" />
        ${dataDots}
      </g>
      <g class="anat-group" data-anat="finder-frames">
        ${frameRect(pad, pad)}
        ${frameRect(pad + 18 * cell, pad)}
        ${frameRect(pad, pad + 18 * cell)}
      </g>
      <g class="anat-group" data-anat="finder-eyeballs">
        ${ballRect(pad, pad)}
        ${ballRect(pad + 18 * cell, pad)}
        ${ballRect(pad, pad + 18 * cell)}
      </g>
      <g class="anat-group" data-anat="alignment">
        <rect x="${ax}" y="${ay}" width="50" height="50" fill="transparent" />
        <rect id="align-frame" x="${ax - 3.5}" y="${ay - 3.5}" width="57" height="57" rx="5"
          fill="none" stroke="${ink}" stroke-width="1.25" stroke-dasharray="3 2.5" opacity="0"
          style="transition: opacity 200ms cubic-bezier(0.2, 0, 0, 1)" />
        <rect x="${ax + 5}" y="${ay + 5}" width="40" height="40" rx="2.5" fill="none" stroke="${ink}" stroke-width="10" />
        <rect x="${ax + 20}" y="${ay + 20}" width="10" height="10" rx="1.2" fill="${ink}" />
      </g>
      <g class="anat-group" data-anat="logo-zone">
        <rect id="lz-dash" x="${pad + 10 * cell + 0.5}" y="${pad + 10 * cell + 0.5}" width="49" height="49" rx="5"
          fill="#FFFFFF" stroke="${ink}" stroke-width="1.25" stroke-dasharray="3.5 2.5" opacity="0.5" />
        <rect x="148" y="148" width="34" height="34" rx="7" fill="#FFFFFF" stroke="${ink}" stroke-width="2" />
        <polygon points="165,155.5 174.5,165 165,174.5 155.5,165" fill="${ink}" />
        <circle cx="165" cy="165" r="3" fill="#FFFFFF" />
      </g>
    `;

    svg.querySelectorAll<SVGGElement>('.anat-group').forEach((g) => {
      const id = g.getAttribute('data-anat') as AnatomyItem['id'] | null;
      if (!id) return;
      g.addEventListener('mouseenter', () => {
        if (!supportsFineHover()) return;
        hoveredAnatomy = id;
        updateAnatomyView();
      });
      g.addEventListener('click', () => {
        pinnedAnatomy = pinnedAnatomy === id ? null : id;
        hoveredAnatomy = null;
        updateAnatomyView();
      });
    });

    svg.addEventListener('mouseleave', () => {
      if (!supportsFineHover()) return;
      hoveredAnatomy = null;
      updateAnatomyView();
    });
  }

  function wireAnatomyList() {
    const list = document.getElementById('anatomy-list');
    if (!list) return;
    const rows = Array.from(list.querySelectorAll<HTMLButtonElement>('[data-anat-row]'));
    rows.forEach((btn, idx) => {
      const id = btn.getAttribute('data-anat-row') as AnatomyItem['id'];
      btn.addEventListener('mouseenter', () => {
        if (!supportsFineHover()) return;
        hoveredAnatomy = id;
        updateAnatomyView();
      });
      btn.addEventListener('click', () => {
        pinnedAnatomy = pinnedAnatomy === id ? null : id;
        hoveredAnatomy = null;
        updateAnatomyView();
      });
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const nextIdx = (idx + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
          const nextBtn = rows[nextIdx];
          pinnedAnatomy = nextBtn.getAttribute('data-anat-row') as AnatomyItem['id'];
          hoveredAnatomy = null;
          updateAnatomyView();
          nextBtn.focus();
        } else if (e.key === 'Escape') {
          pinnedAnatomy = null;
          hoveredAnatomy = null;
          updateAnatomyView();
        }
      });
    });

    list.addEventListener('mouseleave', () => {
      if (!supportsFineHover()) return;
      hoveredAnatomy = null;
      updateAnatomyView();
    });

    document.getElementById('anatomy-reset-btn')?.addEventListener('click', () => {
      pinnedAnatomy = null;
      hoveredAnatomy = null;
      updateAnatomyView();
    });
  }

  // ---------------------------------------------------------------------------
  // 2. SECTION 03: SCANNABILITY RULES LAB
  // ---------------------------------------------------------------------------
  const SCAN_MATRICES: Record<NonNullable<ScannabilityScenario['ecMode']>, number[][]> = {
    L: createQRMatrix(21, 303, 0, 0.48),
    M: createQRMatrix(25, 303, 0, 0.47),
    Q: createQRMatrix(29, 303, 0, 0.45),
    H: createQRMatrix(29, 303, 0, 0.43),
    H25: createQRMatrix(25, 303, 0, 0.43),
    D21: createQRMatrix(21, 509, 0, 0.47),
    D25: createQRMatrix(25, 509, 0, 0.46),
    D33: createQRMatrix(33, 509, 0, 0.45),
    D41: createQRMatrix(41, 509, 0, 0.45),
  };

  let activeScanTab: ScanTabKey = payload.scannability.tabs[0]?.key || 'contrast';
  let activeScenarioIdx = 0;

  function renderScannabilityQR(sc: ScannabilityScenario) {
    const svg = document.getElementById('scan-qr-svg');
    const trimFrame = document.getElementById('scan-trim-frame');
    if (!svg || !trimFrame) return;

    const N = sc.gridSize || 25;
    const mid = Math.floor(N / 2);
    const qz = sc.qz;
    const total = N + qz * 2;
    const cell = 264 / total;
    const ox = qz * cell;
    const oy = qz * cell;
    const matrix = SCAN_MATRICES[sc.ecMode || 'H25'];

    const gradDef = sc.gradStops
      ? `
      <defs>
        <linearGradient id="scanFadeGrad" x1="0" y1="0" x2="264" y2="264" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="${sc.gradStops[0]}" />
          <stop offset="52%" stop-color="${sc.gradStops[1]}" />
          <stop offset="100%" stop-color="${sc.gradStops[2]}" />
        </linearGradient>
      </defs>`
      : '';

    trimFrame.style.backgroundColor = sc.trimBg;
    trimFrame.classList.toggle('ring-1', Boolean(sc.trimRing));
    trimFrame.classList.toggle('ring-zinc-200', Boolean(sc.trimRing));

    const clearSpan = sc.clearSpan || 0;
    const clearHalf = clearSpan > 0 ? Math.floor(clearSpan / 2) : -1;
    const cMin = mid - clearHalf;
    const cMax = mid + clearHalf;
    const isCleared = (r: number, c: number) =>
      clearSpan > 0 && !sc.noClearance && r >= cMin && r <= cMax && c >= cMin && c <= cMax;

    const badgeHalfCells = sc.badgeSpan ? sc.badgeSpan / 2 : 0;
    const isSlicedByLogo = (r: number, c: number) => {
      if (!sc.noClearance || !sc.badgeSpan) return false;
      const dr = Math.abs(r - mid);
      const dc = Math.abs(c - mid);
      const maxD = Math.max(dr, dc);
      return maxD >= Math.floor(badgeHalfCells) && maxD <= Math.ceil(badgeHalfCells);
    };

    const recSpan = sc.recoverySpan || 0;
    const recHalf = recSpan > 0 ? Math.floor(recSpan / 2) : -1;
    const rMin = mid - recHalf;
    const rMax = mid + recHalf;
    const isInRecovery = (r: number, c: number) =>
      recSpan > 0 && r >= rMin && r <= rMax && c >= rMin && c <= rMax;

    const finder = (r0: number, c0: number) => {
      const x = ox + c0 * cell;
      const y = oy + r0 * cell;
      return `
        <rect x="${x + cell * 0.5}" y="${y + cell * 0.5}" width="${cell * 6}" height="${cell * 6}" rx="${cell * 0.4}" fill="none" stroke="${sc.fg}" stroke-width="${cell}" />
        <rect x="${x + cell * 2}" y="${y + cell * 2}" width="${cell * 3}" height="${cell * 3}" rx="${cell * 0.25}" fill="${sc.fg}" />
      `;
    };

    const ALIGN_MAP: Record<number, number> = { 25: 18, 29: 22, 33: 26, 41: 34 };
    const alignCenter = ALIGN_MAP[N] || -1;
    let alignNormal = '';
    let alignClipped = '';
    if (alignCenter > 0) {
      for (let r = alignCenter - 2; r <= alignCenter + 2; r++) {
        for (let c = alignCenter - 2; c <= alignCenter + 2; c++) {
          const isOuter =
            r === alignCenter - 2 ||
            r === alignCenter + 2 ||
            c === alignCenter - 2 ||
            c === alignCenter + 2;
          const isCenter = r === alignCenter && c === alignCenter;
          if (!isOuter && !isCenter) continue;
          const overlapped = isCleared(r, c);
          const dimmed = isInRecovery(r, c) ? ' opacity="0.2"' : '';
          const rectMarkup = `<rect x="${(ox + c * cell + cell * 0.06).toFixed(2)}" y="${(oy + r * cell + cell * 0.06).toFixed(2)}" width="${(cell * 0.88).toFixed(2)}" height="${(cell * 0.88).toFixed(2)}" rx="${(cell * 0.12).toFixed(2)}" fill="${overlapped && sc.clipAlign ? '#DC2626' : sc.fg}"${dimmed} />`;
          if (overlapped && sc.clipAlign) {
            alignClipped += rectMarkup;
          } else if (!overlapped) {
            alignNormal += rectMarkup;
          }
        }
      }
    }

    let dots = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (!matrix[r][c] || isCleared(r, c)) continue;
        const dimmed = isInRecovery(r, c) ? ' opacity="0.18"' : '';
        const dotFill = isSlicedByLogo(r, c) ? '#D97706' : sc.fg;
        dots += `<rect x="${(ox + c * cell + cell * 0.08).toFixed(2)}" y="${(oy + r * cell + cell * 0.08).toFixed(2)}" width="${(cell * 0.84).toFixed(2)}" height="${(cell * 0.84).toFixed(2)}" rx="${(cell * 0.14).toFixed(2)}" fill="${dotFill}"${dimmed} />`;
      }
    }

    let bleedBg = '';
    if (sc.patternBleed) {
      bleedBg = `
        <defs>
          <pattern id="qzBleedPat" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="12" stroke="#71717A" stroke-width="3.5" opacity="0.45" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="264" height="264" fill="url(#qzBleedPat)" />
        <rect x="${ox}" y="${oy}" width="${N * cell}" height="${N * cell}" fill="${sc.bg}" />
      `;
    }

    let recoveryEl = '';
    if (recSpan > 0) {
      const rx = ox + rMin * cell;
      const ry = oy + rMin * cell;
      const rSize = recSpan * cell;
      const cx = ox + (mid + 0.5) * cell;
      const cy = oy + (mid + 0.5) * cell;
      recoveryEl = `
        <rect x="${(rx + 0.5).toFixed(2)}" y="${(ry + 0.5).toFixed(2)}" width="${(rSize - 1).toFixed(2)}" height="${(rSize - 1).toFixed(2)}" rx="4"
          fill="#FFFFFF" fill-opacity="0.35" stroke="#71717A" stroke-width="1" stroke-dasharray="3 2.5" />
        <rect x="${(cx - 20).toFixed(2)}" y="${(cy - 10).toFixed(2)}" width="40" height="20" rx="4"
          fill="#FFFFFF" stroke="#E4E4E7" stroke-width="1" />
        <text x="${cx.toFixed(2)}" y="${(cy + 3.5).toFixed(2)}" text-anchor="middle" fill="#09090B" font-family="JetBrains Mono, monospace" font-size="10" font-weight="600">${sc.recoveryPct}%</text>
      `;
    }

    let logoEl = '';
    if (clearSpan > 0 && sc.badgeSpan) {
      const cwX = ox + cMin * cell;
      const cwY = oy + cMin * cell;
      const cwSize = clearSpan * cell;
      const guideStroke =
        sc.status === 'fail' ? '#DC2626' : sc.status === 'risk' ? '#D97706' : '#D4D4D8';

      const cx = ox + (mid + 0.5) * cell;
      const cy = oy + (mid + 0.5) * cell;
      const badgePx = sc.badgeSpan * cell;
      const bx = cx - badgePx / 2;
      const by = cy - badgePx / 2;
      const badgeRx = sc.oversized ? 9 : 7;

      const guideRect = sc.noClearance
        ? `<rect x="${(bx - 1).toFixed(2)}" y="${(by - 1).toFixed(2)}" width="${(badgePx + 2).toFixed(2)}" height="${(badgePx + 2).toFixed(2)}" rx="${badgeRx}" fill="none" stroke="${guideStroke}" stroke-width="1.25" stroke-dasharray="3 2" />`
        : `<rect x="${(cwX + 0.5).toFixed(2)}" y="${(cwY + 0.5).toFixed(2)}" width="${(cwSize - 1).toFixed(2)}" height="${(cwSize - 1).toFixed(2)}" rx="6" fill="none" stroke="${guideStroke}" stroke-width="1" stroke-dasharray="3 2.5" />`;

      const markR = sc.oversized ? badgePx * 0.24 : badgePx * 0.3;
      const plateFill = sc.oversized
        ? 'rgba(255, 255, 255, 0.88)'
        : sc.noClearance
        ? 'rgba(255, 255, 255, 0.78)'
        : '#FFFFFF';
      const plateStroke = sc.oversized ? '#DC2626' : sc.noClearance ? '#D97706' : '#09090B';

      logoEl = `
        ${guideRect}
        <rect x="${bx.toFixed(2)}" y="${by.toFixed(2)}" width="${badgePx.toFixed(2)}" height="${badgePx.toFixed(2)}" rx="${badgeRx}"
          fill="${plateFill}" stroke="${plateStroke}" stroke-width="${sc.oversized ? '1.5' : '1.75'}" />
        <polygon points="${cx.toFixed(2)},${(cy - markR).toFixed(2)} ${(cx + markR).toFixed(2)},${cy.toFixed(2)} ${cx.toFixed(2)},${(cy + markR).toFixed(2)} ${(cx - markR).toFixed(2)},${cy.toFixed(2)}"
          fill="#09090B" />
        <circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(markR * 0.32).toFixed(2)}" fill="#FFFFFF" />
      `;
    }

    svg.innerHTML = `
      ${gradDef}
      <rect x="0" y="0" width="264" height="264" fill="${sc.bg}" />
      ${bleedBg}
      ${finder(0, 0)}
      ${finder(0, N - 7)}
      ${finder(N - 7, 0)}
      ${alignNormal}
      ${dots}
      ${recoveryEl}
      ${logoEl}
      ${alignClipped}
    `;
  }

  function wireScannabilityPanels() {
    payload.scannability.tabs.forEach((tabData) => {
      const panel = root?.querySelector<HTMLElement>(`[data-scan-panel="${tabData.key}"]`);
      if (!panel) return;
      const scButtons = Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-sc-idx]'));
      scButtons.forEach((btn, idx) => {
        btn.addEventListener('click', () => {
          activeScanTab = tabData.key;
          activeScenarioIdx = idx;
          renderScannability();
        });
        btn.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            activeScanTab = tabData.key;
            activeScenarioIdx =
              (idx + (e.key === 'ArrowDown' ? 1 : -1) + scButtons.length) % scButtons.length;
            renderScannability(true);
          }
        });
      });
    });
  }

  function renderScannability(focusSelected = false) {
    const tabData = payload.scannability.tabs.find((t) => t.key === activeScanTab);
    if (!tabData) return;

    const scenarios = tabData.scenarios;
    const active = scenarios[activeScenarioIdx] || scenarios[0];

    root?.querySelectorAll<HTMLElement>('[data-scan-panel]').forEach((panel) => {
      const isMatch = panel.getAttribute('data-scan-panel') === activeScanTab;
      panel.hidden = !isMatch;
    });

    const activePanel = root?.querySelector<HTMLElement>(`[data-scan-panel="${activeScanTab}"]`);
    if (activePanel) {
      const scButtons = Array.from(
        activePanel.querySelectorAll<HTMLButtonElement>('[data-sc-idx]')
      );
      scButtons.forEach((btn, idx) => {
        const isSelected = idx === activeScenarioIdx;
        btn.setAttribute('aria-checked', String(isSelected));
        btn.setAttribute('tabindex', isSelected ? '0' : '-1');
        btn.classList.toggle('bg-[#FAFAFA]', isSelected);
        btn.classList.toggle('bg-white', !isSelected);
        btn.classList.toggle('hover:bg-[#FAFAFA]/70', !isSelected);
        const bar = btn.querySelector<HTMLElement>('[data-sc-bar]');
        if (bar) bar.classList.toggle('hidden', !isSelected);
      });

      if (focusSelected && scButtons[activeScenarioIdx]) {
        scButtons[activeScenarioIdx].focus();
      }

      const verdictDot = activePanel.querySelector<HTMLElement>('[data-verdict-dot]');
      const verdictLabel = activePanel.querySelector<HTMLElement>('[data-verdict-label]');
      const verdictText = activePanel.querySelector<HTMLElement>('[data-verdict-text]');
      if (verdictDot) {
        verdictDot.className = `mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT_CLASS[active.status]}`;
      }
      if (verdictLabel) verdictLabel.textContent = active.verdictLabel;
      if (verdictText) verdictText.textContent = ` ${active.verdictText}`;
    }

    renderScannabilityQR(active);

    const readoutLabel = document.getElementById('scan-readout-label');
    const readoutVal = document.getElementById('scan-readout-val');
    if (readoutLabel) readoutLabel.textContent = active.readoutLabel;
    if (readoutVal) {
      readoutVal.textContent = active.readoutVal;
      readoutVal.className =
        active.status === 'fail'
          ? 'truncate font-medium htu-text-fail htu-tabular'
          : 'truncate font-medium htu-text-ink htu-tabular';
    }
  }

  const scanTabsContainer = document.getElementById('scan-tabs');
  const scanTabList = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-scan-tab]'));

  function activateScanTab(tabKey: ScanTabKey, scenarioIdx = 0) {
    const tabData = payload.scannability.tabs.find((t) => t.key === tabKey);
    if (!tabData) return;
    activeScanTab = tabKey;
    activeScenarioIdx = Math.max(0, Math.min(scenarioIdx, tabData.scenarios.length - 1));
    scanTabList.forEach((t) => {
      const sel = t.getAttribute('data-scan-tab') === tabKey;
      t.setAttribute('aria-selected', String(sel));
      t.setAttribute('tabindex', sel ? '0' : '-1');
      t.classList.toggle('htu-text-ink', sel);
      t.classList.toggle('htu-text-secondary', !sel);

      if (sel && scanTabsContainer) {
        const targetLeft =
          t.offsetLeft - scanTabsContainer.clientWidth / 2 + t.clientWidth / 2;
        scanTabsContainer.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
    });
    renderScannability();
  }

  scanTabList.forEach((tab, idx) => {
    tab.setAttribute('tabindex', idx === 0 ? '0' : '-1');
    tab.addEventListener('click', () => {
      const key = tab.getAttribute('data-scan-tab') as ScanTabKey;
      activateScanTab(key, 0);
    });
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const nextIdx =
          (idx + (e.key === 'ArrowRight' ? 1 : -1) + scanTabList.length) % scanTabList.length;
        const nextTab = scanTabList[nextIdx];
        activateScanTab(nextTab.getAttribute('data-scan-tab') as ScanTabKey, 0);
        nextTab.focus();
      }
    });
  });

  function jumpToScanProof(tabKey: ScanTabKey, scIdx: number) {
    activateScanTab(tabKey, scIdx);
    const section = document.getElementById('scannability');
    const stage = document.getElementById('scannability-stage');
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (stage) {
      stage.classList.add('border-zinc-950');
      window.setTimeout(() => stage.classList.remove('border-zinc-950'), 900);
    }
  }

  root.querySelectorAll<HTMLElement>('[data-jump-scan]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tabKey = btn.getAttribute('data-jump-scan') as ScanTabKey;
      const scIdx = Number(btn.getAttribute('data-jump-idx') || 0);
      jumpToScanProof(tabKey, scIdx);
    });
  });

  // ---------------------------------------------------------------------------
  // 3. SECTION 04: PRINT SIZING CALCULATOR
  // ---------------------------------------------------------------------------
  let activeMedium: PrintMediumKey = 'card';
  let activeDensity: 'short' | 'dense' = 'short';
  let activeUnit: 'cm' | 'in' = 'cm';
  let currentPrintSpecSummary = '';

  const activePillCls =
    'min-h-[32px] rounded-[4px] bg-surface-container-lowest border border-outline-variant px-2.5 py-1 font-semibold text-on-surface transition';
  const inactivePillCls =
    'min-h-[32px] rounded-[4px] border border-transparent px-2.5 py-1 font-medium text-on-surface-variant transition hover:text-on-surface';

  function renderPrintSizing() {
    const medium =
      payload.printSizing.mediums.find((m) => m.key === activeMedium) ||
      payload.printSizing.mediums[0];
    if (!medium) return;

    const metrics = computePrintMetrics(medium, activeDensity, activeUnit, payload.printSizing);
    currentPrintSpecSummary = metrics.summary;

    const diagram = document.getElementById('print-diagram-svg');
    const ruleNoteEl = document.getElementById('print-rule-note');
    const sizeEl = document.getElementById('spec-size');
    const distEl = document.getElementById('spec-dist');
    const pngEl = document.getElementById('spec-png');
    const exportEl = document.getElementById('spec-export');
    const ecEl = document.getElementById('spec-ec');

    if (diagram) diagram.innerHTML = drawPrintMediumDiagram(medium.key, metrics.dimLabel);
    if (ruleNoteEl) ruleNoteEl.textContent = metrics.ruleNote;
    if (sizeEl) sizeEl.textContent = metrics.sizeStr;
    if (distEl) distEl.textContent = metrics.distStr;
    if (pngEl) pngEl.textContent = metrics.pngStr;
    if (exportEl) exportEl.textContent = medium.exportFmt;
    if (ecEl) ecEl.textContent = medium.ec;

    root?.querySelectorAll<HTMLButtonElement>('.medium-btn').forEach((btn) => {
      const sel = btn.getAttribute('data-medium') === activeMedium;
      btn.setAttribute('aria-pressed', String(sel));
      btn.setAttribute('aria-selected', String(sel));
      btn.classList.toggle('htu-text-ink', sel);
      btn.classList.toggle('htu-text-secondary', !sel);
    });
  }

  root.querySelectorAll<HTMLButtonElement>('.medium-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeMedium = btn.getAttribute('data-medium') as PrintMediumKey;
      renderPrintSizing();
    });
  });

  const densityShortBtn = document.getElementById('density-short');
  const densityDenseBtn = document.getElementById('density-dense');
  densityShortBtn?.addEventListener('click', () => {
    activeDensity = 'short';
    densityShortBtn.setAttribute('aria-pressed', 'true');
    densityDenseBtn?.setAttribute('aria-pressed', 'false');
    densityShortBtn.className = activePillCls;
    if (densityDenseBtn) densityDenseBtn.className = inactivePillCls;
    renderPrintSizing();
  });
  densityDenseBtn?.addEventListener('click', () => {
    activeDensity = 'dense';
    densityDenseBtn.setAttribute('aria-pressed', 'true');
    densityShortBtn?.setAttribute('aria-pressed', 'false');
    densityDenseBtn.className = activePillCls;
    if (densityShortBtn) densityShortBtn.className = inactivePillCls;
    renderPrintSizing();
  });

  const unitCmBtn = document.getElementById('unit-cm');
  const unitInBtn = document.getElementById('unit-in');
  unitCmBtn?.addEventListener('click', () => {
    activeUnit = 'cm';
    unitCmBtn.setAttribute('aria-pressed', 'true');
    unitInBtn?.setAttribute('aria-pressed', 'false');
    unitCmBtn.className = activePillCls;
    if (unitInBtn) unitInBtn.className = inactivePillCls;
    renderPrintSizing();
  });
  unitInBtn?.addEventListener('click', () => {
    activeUnit = 'in';
    unitInBtn.setAttribute('aria-pressed', 'true');
    unitCmBtn?.setAttribute('aria-pressed', 'false');
    unitInBtn.className = activePillCls;
    if (unitCmBtn) unitCmBtn.className = inactivePillCls;
    renderPrintSizing();
  });

  const copyPrintSpecBtn = document.getElementById('copy-print-spec');
  let copySpecTimer: number | null = null;
  copyPrintSpecBtn?.addEventListener('click', async () => {
    if (await copyToClipboard(currentPrintSpecSummary)) {
      const span = copyPrintSpecBtn.querySelector('span');
      if (span) span.textContent = payload.copiedLabel;
      copyPrintSpecBtn.classList.add('border-outline', 'bg-surface-container-low', 'text-on-surface');
      if (copySpecTimer !== null) window.clearTimeout(copySpecTimer);
      copySpecTimer = window.setTimeout(() => {
        if (span) span.textContent = payload.printSizing.copySpecLabel;
        copyPrintSpecBtn.classList.remove('border-outline', 'bg-surface-container-low', 'text-on-surface');
      }, 1600);
    }
  });

  // ---------------------------------------------------------------------------
  // 4. SECTION 05: EXPORT FORMAT DIM FILTER & 1x / 8x ZOOM TOGGLE
  // ---------------------------------------------------------------------------
  root.querySelectorAll<HTMLButtonElement>('.fmt-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-fmt-filter') || 'all';
      root.querySelectorAll<HTMLButtonElement>('.fmt-filter-btn').forEach((b) => {
        const sel = b === btn;
        b.setAttribute('aria-pressed', String(sel));
        b.setAttribute('aria-selected', String(sel));
        b.classList.toggle('htu-text-ink', sel);
        b.classList.toggle('htu-text-secondary', !sel);
      });

      root.querySelectorAll<HTMLElement>('.format-row').forEach((row) => {
        const tags = (row.getAttribute('data-tags') || '').split(' ');
        row.classList.toggle('is-dimmed', filter !== 'all' && !tags.includes(filter));
      });
    });
  });

  const zoom1x = document.getElementById('zoom-1x');
  const zoom8x = document.getElementById('zoom-8x');
  const svg1x = document.getElementById('svg-edge-1x');
  const svg8x = document.getElementById('svg-edge-8x');
  const png1x = document.getElementById('png-edge-1x');
  const png8x = document.getElementById('png-edge-8x');
  const svgEdgeCaption = document.getElementById('svg-edge-caption');
  const pngEdgeCaption = document.getElementById('png-edge-caption');

  function setZoomMode(is8x: boolean) {
    zoom1x?.setAttribute('aria-pressed', String(!is8x));
    zoom8x?.setAttribute('aria-pressed', String(is8x));

    if (zoom1x) zoom1x.className = !is8x ? activePillCls : inactivePillCls;
    if (zoom8x) zoom8x.className = is8x ? activePillCls : inactivePillCls;

    [svg1x, png1x].forEach((el) => {
      if (!el) return;
      el.classList.toggle('opacity-100', !is8x);
      el.classList.toggle('scale-100', !is8x);
      el.classList.toggle('opacity-0', is8x);
      el.classList.toggle('scale-95', is8x);
    });
    [svg8x, png8x].forEach((el) => {
      if (!el) return;
      el.classList.toggle('opacity-100', is8x);
      el.classList.toggle('scale-100', is8x);
      el.classList.toggle('opacity-0', !is8x);
      el.classList.toggle('scale-95', !is8x);
    });

    if (svgEdgeCaption && pngEdgeCaption) {
      svgEdgeCaption.textContent = is8x
        ? payload.formats.edgeCheck.svgCaption8x
        : payload.formats.edgeCheck.caption1x;
      pngEdgeCaption.textContent = is8x
        ? payload.formats.edgeCheck.pngCaption8x
        : payload.formats.edgeCheck.caption1x;
    }
  }

  zoom1x?.addEventListener('click', () => setZoomMode(false));
  zoom8x?.addEventListener('click', () => setZoomMode(true));

  // ---------------------------------------------------------------------------
  // 5. SECTION 06: 1-CLICK DIAGNOSTIC TRIAGE & PRE-PRINT FLIGHT CHECK
  // ---------------------------------------------------------------------------
  let activeSymptom: SymptomKey = payload.troubleshoot.symptoms[0]?.key || 'ignores';
  const triageTabList = Array.from(root.querySelectorAll<HTMLButtonElement>('.triage-btn'));

  function renderTriage() {
    root?.querySelectorAll<HTMLElement>('[data-triage-panel]').forEach((panel) => {
      panel.hidden = panel.getAttribute('data-triage-panel') !== activeSymptom;
    });

    triageTabList.forEach((btn) => {
      const sel = btn.getAttribute('data-symptom') === activeSymptom;
      btn.setAttribute('aria-selected', String(sel));
      btn.setAttribute('tabindex', sel ? '0' : '-1');
      btn.classList.toggle('htu-text-ink', sel);
      btn.classList.toggle('htu-text-secondary', !sel);
    });
  }

  triageTabList.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      activeSymptom = btn.getAttribute('data-symptom') as SymptomKey;
      renderTriage();
    });
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const nextIdx =
          (idx + (e.key === 'ArrowRight' ? 1 : -1) + triageTabList.length) % triageTabList.length;
        const nextBtn = triageTabList[nextIdx];
        activeSymptom = nextBtn.getAttribute('data-symptom') as SymptomKey;
        renderTriage();
        nextBtn.focus();
      }
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-triage-proof]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const jumpType = btn.getAttribute('data-jump-type');
      const scanTab = btn.getAttribute('data-scan-tab') as ScanTabKey;
      const scanIdx = Number(btn.getAttribute('data-scan-idx') || 0);
      if (jumpType === 'scan' && scanTab) {
        jumpToScanProof(scanTab, scanIdx);
      } else if (jumpType === 'edge-check') {
        setZoomMode(true);
        const card = document.getElementById('edge-check-card');
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.classList.add('border-zinc-950');
          window.setTimeout(() => card.classList.remove('border-zinc-950'), 900);
        }
      }
    });
  });

  const flightCheckboxes = Array.from(root.querySelectorAll<HTMLInputElement>('.flight-cb'));
  const flightStatusEl = document.getElementById('flight-status');
  const flightCountEl = document.getElementById('flight-count');
  const flightDotEl = document.getElementById('flight-dot');
  const flightResetBtn = document.getElementById('flight-reset');

  function updateFlightCheck() {
    let checked = 0;
    flightCheckboxes.forEach((cb) => {
      const row = cb.closest('.flight-item');
      if (cb.checked) checked++;
      row?.classList.toggle('is-checked', cb.checked);
    });

    const total = flightCheckboxes.length;
    const allReady = checked === total && total > 0;

    if (flightStatusEl) {
      flightStatusEl.className = allReady
        ? 'inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11.5px] font-medium text-emerald-800 htu-tabular transition-colors'
        : 'inline-flex items-center gap-1.5 font-mono text-[11.5px] htu-text-muted htu-tabular transition-colors';
    }
    if (flightCountEl) {
      flightCountEl.textContent = allReady
        ? payload.troubleshoot.readyForPressLabel
        : `${checked} / ${total} ${payload.troubleshoot.checkedCountSuffix}`;
    }
    if (flightDotEl) {
      flightDotEl.className = allReady
        ? 'h-1.5 w-1.5 rounded-full bg-emerald-600'
        : checked > 0
        ? 'h-1.5 w-1.5 rounded-full htu-bg-ink'
        : 'h-1.5 w-1.5 rounded-full bg-zinc-300';
    }
    flightResetBtn?.classList.toggle('invisible', checked === 0);
  }

  flightCheckboxes.forEach((cb) => cb.addEventListener('change', updateFlightCheck));
  flightResetBtn?.addEventListener('click', () => {
    flightCheckboxes.forEach((cb) => {
      cb.checked = false;
    });
    updateFlightCheck();
  });

  // ---------------------------------------------------------------------------
  // 6. SHAREABLE SECTION ANCHORS & CLEAN PRINT EXPANSION
  // ---------------------------------------------------------------------------
  root.querySelectorAll<HTMLButtonElement>('[data-copy-anchor]').forEach((btn) => {
    let timer: number | null = null;
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-copy-anchor');
      const base = window.location.href.split('#')[0];
      if (await copyToClipboard(`${base}#${id}`)) {
        btn.textContent = payload.copiedLabel;
        btn.classList.add('is-copied', 'htu-text-ink');
        if (timer !== null) window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          btn.textContent = '#';
          btn.classList.remove('is-copied', 'htu-text-ink');
        }, 1500);
      }
    });
  });

  let closedBeforePrint: HTMLDetailsElement[] = [];
  window.addEventListener('beforeprint', () => {
    closedBeforePrint = [];
    root.querySelectorAll<HTMLDetailsElement>('#faq details').forEach((d) => {
      if (!d.open) {
        closedBeforePrint.push(d);
        d.open = true;
      }
    });
  });
  window.addEventListener('afterprint', () => {
    closedBeforePrint.forEach((d) => {
      d.open = false;
    });
    closedBeforePrint = [];
  });

  // ---------------------------------------------------------------------------
  // 7. SCROLL-SPY & 1.5PX READING PROGRESS HAIRLINE
  // ---------------------------------------------------------------------------
  const sectionIds = [
    'anatomy',
    'workflow',
    'scannability',
    'print-sizing',
    'formats',
    'troubleshoot',
    'faq',
  ];
  const tocLinks = root.querySelectorAll<HTMLAnchorElement>('[data-toc]');
  const mobileTocLinks = root.querySelectorAll<HTMLAnchorElement>('[data-mobile-toc]');
  const mobileJumpBar = document.getElementById('mobile-jump-bar');
  const readingProgressBar = document.getElementById('reading-progress');
  let lastActiveTocId = '';
  let scrollRafId: number | null = null;

  function setActiveToc(id: string) {
    if (id === lastActiveTocId) return;
    lastActiveTocId = id;

    tocLinks.forEach((link) =>
      link.classList.toggle('is-active', link.getAttribute('data-toc') === id)
    );
    mobileTocLinks.forEach((link) => {
      const active = link.getAttribute('data-mobile-toc') === id;
      link.classList.toggle('htu-bg-ink', active);
      link.classList.toggle('text-white', active);
      link.classList.toggle('htu-text-secondary', !active);

      if (active && mobileJumpBar) {
        const targetLeft =
          link.offsetLeft - mobileJumpBar.clientWidth / 2 + link.clientWidth / 2;
        mobileJumpBar.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
    });
  }

  function computeActiveSection() {
    scrollRafId = null;

    if (readingProgressBar) {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const pct =
        scrollable > 0 ? Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100)) : 0;
      readingProgressBar.style.width = `${pct.toFixed(2)}%`;
    }

    const nearBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 48;
    if (nearBottom) {
      setActiveToc('faq');
      return;
    }

    const threshold = computeScrollSpyThreshold(window.innerWidth, window.innerHeight);
    let currentId = sectionIds[0];

    for (let i = 0; i < sectionIds.length; i++) {
      const el = document.getElementById(sectionIds[i]);
      if (!el) continue;
      if (el.getBoundingClientRect().top <= threshold) {
        currentId = sectionIds[i];
      } else {
        break;
      }
    }

    const sidebarStudioCta = document.getElementById('sidebar-studio-cta');
    const heroStudioBtn = document.getElementById('hero-start-creating-btn');
    if (sidebarStudioCta && heroStudioBtn) {
      const heroPassed = heroStudioBtn.getBoundingClientRect().bottom < 64;
      sidebarStudioCta.classList.toggle('opacity-0', !heroPassed);
      sidebarStudioCta.classList.toggle('pointer-events-none', !heroPassed);
      sidebarStudioCta.classList.toggle('translate-y-1', !heroPassed);
    }

    setActiveToc(currentId);
  }

  function scheduleScrollSpy() {
    if (scrollRafId === null) {
      scrollRafId = window.requestAnimationFrame(computeActiveSection);
    }
  }

  window.addEventListener('scroll', scheduleScrollSpy, { passive: true });
  window.addEventListener('resize', scheduleScrollSpy, { passive: true });

  // Initialize interactive views
  buildAnatomySVG();
  wireAnatomyList();
  updateAnatomyView();
  wireScannabilityPanels();
  renderScannability();
  renderPrintSizing();
  setZoomMode(true);
  renderTriage();
  updateFlightCheck();
  computeActiveSection();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHowToUseGuide);
  } else {
    initHowToUseGuide();
  }
  document.addEventListener('astro:page-load', initHowToUseGuide);
}
