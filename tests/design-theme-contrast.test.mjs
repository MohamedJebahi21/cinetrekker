import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const css = await readFile(new URL("../src/index.css", import.meta.url), "utf8");

function luminance(value) {
  const [h, s, l] = value.match(/[\d.]+/g).map(Number);
  const saturation = s / 100;
  const lightness = l / 100;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs((h / 60) % 2 - 1));
  const m = lightness - chroma / 2;
  const channels = h < 60 ? [chroma, x, 0] : h < 120 ? [x, chroma, 0] :
    h < 180 ? [0, chroma, x] : h < 240 ? [0, x, chroma] :
    h < 300 ? [x, 0, chroma] : [chroma, 0, x];
  return channels.map((c) => c + m).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
}

const dark = css.indexOf("  .dark {");
const oled = css.indexOf('  [data-theme="oled"] {');
for (const [theme, block] of [["light", css.slice(0, dark)], ["dark", css.slice(dark, oled)], ["oled", css.slice(oled).split("}")[0]]]) {
  const tokens = Object.fromEntries([...block.matchAll(/--([\w-]+):\s*([\d.]+ [\d.]+% [\d.]+%);/g)].map((m) => [m[1], m[2]]));
  test(theme + " theme has readable semantic text and focus colors", () => {
    for (const [foreground, background, minimum] of [
      ["foreground", "background", 4.5], ["muted-foreground", "card", 4.5],
      ["primary-foreground", "primary", 4.5], ["ring", "background", 3],
    ]) {
      const [low, high] = [luminance(tokens[foreground]), luminance(tokens[background])].sort((a, b) => a - b);
      assert.ok((high + 0.05) / (low + 0.05) >= minimum, foreground + " on " + background);
    }
  });
}
