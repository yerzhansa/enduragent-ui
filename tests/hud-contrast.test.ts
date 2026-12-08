import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

type Rgb = readonly [number, number, number];

const tokensPath = resolve(import.meta.dirname, "..", "src", "styles", "tokens.css");
const WHITE: Rgb = [255, 255, 255];
const OPACITY_CYCLE = [0.8, 0.9, 1] as const;
const TEXT_AA = 4.5;
const NON_TEXT_AA = 3;
const ZONES = [1, 2, 3, 4, 5, 6, 7].map((zone) => `--zone-${String(zone)}`);

async function rootTokens(): Promise<ReadonlyMap<string, string>> {
  const source = (await readFile(tokensPath, "utf8")).replace(/\/\*[\s\S]*?\*\//gu, "");
  const open = source.indexOf(":root {");
  const body = source.slice(open, source.indexOf("\n}", open));
  return new Map([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/gu)].map((m) => [m[1], m[2].trim()]));
}

function hex(value: string): Rgb {
  const match = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/iu.exec(value);
  if (match === null) throw new Error(`Expected #rrggbb, got ${value}`);
  return [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)];
}

function rgba(value: string): { rgb: Rgb; alpha: number } {
  const match = /^rgb\((\d+) (\d+) (\d+) \/ (\d+)%\)$/u.exec(value);
  if (match === null) throw new Error(`Expected rgb(r g b / a%), got ${value}`);
  return { rgb: [Number(match[1]), Number(match[2]), Number(match[3])], alpha: Number(match[4]) / 100 };
}

function over(top: Rgb, alpha: number, bottom: Rgb): Rgb {
  return [0, 1, 2].map((i) => top[i] * alpha + bottom[i] * (1 - alpha)) as unknown as Rgb;
}

// WCAG 2.1 relative luminance; the sRGB threshold 0.04045 (IEC 61966-2-1) gives the same results as the spec's 0.03928 for 8-bit channels.
function luminance(color: Rgb): number {
  const [r, g, b] = color.map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

async function hud() {
  const tokens = await rootTokens();
  const read = (name: string): string => {
    const value = tokens.get(name);
    if (value === undefined) throw new Error(`${name} is not declared in :root`);
    return value;
  };
  const scrim = rgba(read("--hud-bg"));
  const backgrounds: ReadonlyArray<readonly [string, Rgb]> = [
    ...OPACITY_CYCLE.map(
      (alpha) => [`--hud-bg at ${String(alpha * 100)}% over #ffffff`, over(scrim.rgb, alpha, WHITE)] as const,
    ),
    ["--hud-surface", hex(read("--hud-surface"))],
  ];
  return { read, scrim, backgrounds };
}

describe("indoor trainer HUD contrast (WCAG 2.1)", () => {
  it("keeps the default scrim inside the 80% / 90% / 100% opacity cycle", async () => {
    const { scrim } = await hud();
    expect(scrim.alpha).toBeGreaterThanOrEqual(Math.min(...OPACITY_CYCLE));
  });

  it("matches the primary HUD ink to the dark theme ink", async () => {
    const { read } = await hud();
    expect(read("--hud-ink")).toBe("#e6ebf2");
  });

  for (const ink of ["--hud-ink", "--hud-ink-2"])
    it(`passes AA text contrast for ${ink} over worst-case white video and the opaque surface`, async () => {
      const { read, backgrounds } = await hud();
      for (const [name, background] of backgrounds) {
        const ratio = Number(contrast(hex(read(ink)), background).toFixed(2));
        expect({ name, ratio, passes: ratio >= TEXT_AA }).toEqual({ name, ratio, passes: true });
      }
    });

  for (const zone of ZONES)
    it(`passes non-text contrast for ${zone} over worst-case white video and the opaque surface`, async () => {
      const { read, backgrounds } = await hud();
      for (const [name, background] of backgrounds) {
        const ratio = Number(contrast(hex(read(zone)), background).toFixed(2));
        expect({ name, ratio, passes: ratio >= NON_TEXT_AA }).toEqual({ name, ratio, passes: true });
      }
    });

  it("reproduces the published contrast figures", () => {
    const scrim: Rgb = [15, 21, 32];
    expect(contrast(hex("#e6ebf2"), over(scrim, 0.9, WHITE))).toBeCloseTo(11.64, 2);
    expect(contrast(hex("#b0bcc9"), over(scrim, 0.8, WHITE))).toBeCloseTo(5.09, 2);
    expect(contrast(hex("#93a0af"), over(scrim, 0.8, WHITE))).toBeLessThan(TEXT_AA);
    expect(contrast(hex("#e6ebf2"), hex("#161e2b"))).toBeCloseTo(13.97, 2);
    expect(contrast(hex("#b0bcc9"), hex("#161e2b"))).toBeCloseTo(8.67, 2);
  });
});
