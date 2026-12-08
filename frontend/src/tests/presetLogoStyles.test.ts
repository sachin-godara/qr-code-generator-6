import { describe, expect, it } from "vitest";
import { LOGO_ITEMS, PRESET_LOGO_BRAND_COLORS, PRESET_LOGO_SOFT_COLORS } from "@/components/previews/SvgIcons";
import { getPresetLogoSvgString } from "@/data/presetLogoSvgs";
import { STUDIO_METRICS } from "@/data/metrics";
import en from "@/i18n/locales/en.json";
import es from "@/i18n/locales/es.json";
import de from "@/i18n/locales/de.json";
import pt from "@/i18n/locales/pt.json";
import tr from "@/i18n/locales/tr.json";

describe("Preset Logo Sculpted Solid & Visual Styles", () => {
  const nonNoneItems = LOGO_ITEMS.filter((item) => item.id !== "None");

  it("includes all 70 preset logos including all new concepts", () => {
    expect(nonNoneItems).toHaveLength(70);
    expect(STUDIO_METRICS.logoCount).toBe(70);

    for (const expectedId of [
      "Dining",
      "Cocktail",
      "Ticket",
      "RealEstate",
      "Gift",
      "Podcast",
      "Verified",
      "Book",
      "Download",
      "TipJar",
      "Pizza",
      "Camera",
      "Apple",
      "Crypto",
      "Slack",
      "VideoCall",
      "Coupon",
      "Delivery",
      "Receipt",
      "Eco",
      "Parking",
      "Hotel",
      "Medical",
      "Education",
    ]) {
      expect(nonNoneItems.some((item) => item.id === expectedId)).toBe(true);
    }
  });

  it("renders every logo on a unified 64x64 viewBox with brand & soft colors and no template leaks", () => {
    for (const item of nonNoneItems) {
      expect(PRESET_LOGO_BRAND_COLORS[item.id]).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(PRESET_LOGO_SOFT_COLORS[item.id]).toMatch(/^#[0-9a-fA-F]{6}$/);

      const svg = getPresetLogoSvgString(item.id, "#18181b", "#18181b", "#ea580c", "#fed7aa", "sculpted");
      expect(svg).toBeTruthy();
      expect(svg).toContain('viewBox="0 0 64 64"');
      expect(svg).not.toContain("${");

      const classicSvg = getPresetLogoSvgString(item.id, "#18181b", "#18181b", "#ea580c", "#18181b", "classic");
      expect(classicSvg).toBeTruthy();
      expect(classicSvg).toContain("<svg");
      expect(classicSvg).not.toContain("${");
    }
  });

  it("provides full i18n parity for all 4 new Icon Visual Styles across all 5 locales", () => {
    const locales = { en, es, de, pt, tr };
    const requiredStyles = ["sculpted", "editorial", "diecut", "swiss", "badge", "duotone", "glyph"] as const;

    for (const [code, dict] of Object.entries(locales)) {
      expect(dict.studio.logo.iconVisualStyle, `${code} missing iconVisualStyle`).toBeTruthy();
      for (const styleKey of requiredStyles) {
        expect(
          dict.studio.logoStyles[styleKey],
          `${code} missing studio.logoStyles.${styleKey}`
        ).toBeTruthy();
      }
    }
  });
});
