import { describe, it, expect } from 'vitest';
import { locales } from '../i18n/config';
import { STUDIO_METRICS } from '../data/metrics';
import { STUDIO_METRIC_NUMBERS } from '../data/studioMetricNumbers';
import { howToUseContent } from '../data/howToUseContent';
import { computePrintMetrics, computeScrollSpyThreshold, createQRMatrix } from '../scripts/howToUseGuide';

describe('HowToUseGuide localized content parity', () => {
  it('provides full content parity across all 5 locales without oversized titles', () => {
    for (const loc of locales) {
      const c = howToUseContent[loc];
      expect(c, `Missing locale ${loc}`).toBeDefined();
      expect(c.title.length).toBeGreaterThan(10);
      expect(c.title.length).toBeLessThanOrEqual(60);
      expect(c.desc.length).toBeGreaterThan(40);
      expect(c.goldenSpecs).toHaveLength(4);
      expect(c.sections).toHaveLength(7);
      expect(c.anatomy.items).toHaveLength(6);
      expect(c.workflow.steps).toHaveLength(5);
      expect(c.workflow.capabilitiesItems).toHaveLength(4);
      expect(c.workflow.shortcuts).toHaveLength(4);
      expect(c.scannability.tabs).toHaveLength(5);
      for (const tab of c.scannability.tabs) {
        expect(tab.scenarios, `${loc}.${tab.key}`).toHaveLength(4);
      }
      expect(c.printSizing.mediums).toHaveLength(5);
      expect(c.formats.rows).toHaveLength(4);
      expect(c.troubleshoot.symptoms).toHaveLength(4);
      expect(c.troubleshoot.flightItems).toHaveLength(5);
      expect(c.faq.items).toHaveLength(7);

      // Verify GEO Answer Capsules (Sections 01-06) contain rich standalone 40-60 word explanations
      const formatsIntroText = c.formats.introSegments.map((s) => s.text).join('').trim();
      const capsules = [
        c.anatomy.intro,
        c.workflow.intro,
        c.scannability.intro,
        c.printSizing.intro,
        formatsIntroText,
        c.troubleshoot.intro,
      ];
      for (const cap of capsules) {
        const words = cap.trim().split(/\s+/).length;
        expect(words, `${loc} capsule "${cap.slice(0, 40)}"`).toBeGreaterThanOrEqual(40);
        expect(words, `${loc} capsule "${cap.slice(0, 40)}"`).toBeLessThanOrEqual(60);
      }

      // Verify contextual internal links exist for hub-and-spoke architecture
      expect(c.workflow.relatedLinks.length).toBeGreaterThanOrEqual(3);
      expect(c.scannability.relatedLinks.length).toBeGreaterThanOrEqual(2);
      expect(c.printSizing.relatedLinks.length).toBeGreaterThanOrEqual(2);
      expect(c.formats.relatedLinks.length).toBeGreaterThanOrEqual(1);
      expect(c.troubleshoot.relatedLinks.length).toBeGreaterThanOrEqual(2);
      expect(c.faq.relatedLinks.length).toBeGreaterThanOrEqual(1);
    }

    // Regression guard against Spanish/Portuguese accent bleed in German copy
    expect(JSON.stringify(howToUseContent.de)).not.toContain('Ráster');
  });

  it('syncs catalog counts dynamically with STUDIO_METRICS', () => {
    expect(STUDIO_METRIC_NUMBERS).toEqual(STUDIO_METRICS);
    for (const loc of locales) {
      const serialized = JSON.stringify(howToUseContent[loc]);
      expect(serialized).toContain(String(STUDIO_METRICS.dotCount));
      expect(serialized).toContain(String(STUDIO_METRICS.eyeFrameCount));
      expect(serialized).toContain(String(STUDIO_METRICS.eyeballCount));
      expect(serialized).toContain(String(STUDIO_METRICS.templateCount));
      expect(serialized).toContain(String(STUDIO_METRICS.logoCount));
      expect(serialized).toContain(String(STUDIO_METRICS.maxPngPx));
    }
  });
});

describe('HowToUseGuide deterministic QR matrix & print sizing math', () => {
  it('generates valid square matrices with timing patterns and cleared logo windows', () => {
    const grid25 = createQRMatrix(25, 101, 2);
    expect(grid25).toHaveLength(25);
    expect(grid25[0]).toHaveLength(25);
    // Timing pattern row 6 alternating modules between 8..16
    expect(grid25[6][8]).toBe(1);
    expect(grid25[6][9]).toBe(0);
    expect(grid25[6][10]).toBe(1);
    // Cleared 5x5 center window around (12, 12) for radius 2
    for (let r = 10; r <= 14; r++) {
      for (let c = 10; c <= 14; c++) {
        expect(grid25[r][c]).toBe(0);
      }
    }

    const grid41 = createQRMatrix(41, 509, 0);
    expect(grid41).toHaveLength(41);
    expect(grid41[40]).toHaveLength(41);
  });

  it('computes print sizing metrics for short/dense payloads and cm/in units', () => {
    const enPrint = howToUseContent.en.printSizing;
    const card = enPrint.mediums.find((m) => m.key === 'card')!;
    const banner = enPrint.mediums.find((m) => m.key === 'banner')!;

    const cardShortCm = computePrintMetrics(card, 'short', 'cm', enPrint);
    expect(cardShortCm.effSizeCm).toBe(2.0);
    expect(cardShortCm.sizeStr).toBe('2.0 × 2.0 cm');
    expect(cardShortCm.distStr).toBe('20 cm');
    expect(cardShortCm.pngStr).toBe('≥ 240 × 240 px');

    const cardDenseIn = computePrintMetrics(card, 'dense', 'in', enPrint);
    expect(cardDenseIn.effSizeCm).toBe(2.5);
    expect(cardDenseIn.sizeStr).toBe('0.98 × 0.98 in');
    expect(cardDenseIn.pngStr).toBe('≥ 300 × 300 px');

    const bannerVector = computePrintMetrics(banner, 'short', 'cm', enPrint);
    expect(bannerVector.pngStr).toBe(enPrint.vectorOnlyLabel);
    expect(bannerVector.distStr).toBe('3.0 m');

    // German locale uses comma decimals consistently
    const dePrint = howToUseContent.de.printSizing;
    const deCard = dePrint.mediums.find((m) => m.key === 'card')!;
    const deCardShort = computePrintMetrics(deCard, 'short', 'cm', dePrint);
    expect(deCardShort.sizeStr).toBe('2,0 × 2,0 cm');
  });

  it('computes scroll-spy activation threshold at ~42% viewport height with desktop/mobile floors', () => {
    expect(computeScrollSpyThreshold(1280, 800)).toBe(336);
    expect(computeScrollSpyThreshold(1280, 400)).toBe(220);
    expect(computeScrollSpyThreshold(390, 844)).toBe(354);
    expect(computeScrollSpyThreshold(390, 400)).toBe(200);
  });
});
