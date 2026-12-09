import fs from 'node:fs';
import path from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  BRAND_COLORS,
  BRAND_FAVICON_16_PATHS,
  BRAND_MARK_PATHS,
  BRAND_MARK_VIEWBOX,
  BRAND_NAME,
  buildBrandMarkSvgString,
} from '../data/brandIdentity';
import { BrandMark } from '../react/components/BrandMark';

describe('Brand Identity & BrandMark', () => {
  it('builds a clean mask-free 100x100 B1.B SVG with unified Crisp Ink and Studio Cobalt palette', () => {
    const svg = buildBrandMarkSvgString();
    expect(svg).toContain(`viewBox="${BRAND_MARK_VIEWBOX}"`);
    expect(svg).toContain(BRAND_COLORS.ink);
    expect(svg).toContain(BRAND_COLORS.accent);
    expect(svg).not.toMatch(/<mask|<clipPath|#7316f5|#a471ff/i);
    expect(Object.keys(BRAND_MARK_PATHS)).toHaveLength(6);
    expect(Object.keys(BRAND_FAVICON_16_PATHS)).toHaveLength(6);
  });

  it('renders BrandMark in React with contiguous GenerateCustomQR wordmark text', () => {
    const { container } = render(<BrandMark size="sm" />);
    expect(screen.getByText(BRAND_NAME)).toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('viewBox', BRAND_MARK_VIEWBOX);
    expect(container.querySelector('mask')).toBeNull();
  });

  it('renders crisp Dark-Squircle favicon.svg without CSS transform hacks and removes legacy splatter debris', () => {
    const publicDir = path.resolve(__dirname, '../../public');
    const faviconSvg = fs.readFileSync(path.join(publicDir, 'favicon.svg'), 'utf-8');
    expect(faviconSvg).toContain('viewBox="0 0 32 32"');
    expect(faviconSvg).toContain('#18181b');
    expect(faviconSvg).toContain('#3b82f6');
    expect(faviconSvg).not.toMatch(/#7316f5|#a471ff|<mask|transform:/i);

    expect(fs.existsSync(path.join(publicDir, 'icons'))).toBe(false);
    expect(fs.existsSync(path.join(publicDir, 'icons.svg'))).toBe(false);
  });
});

