import test from "node:test";
import assert from "node:assert/strict";
import tokens from "../../../docs/05-design/design-tokens.json" with { type: "json" };
function luminance(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((pair) => parseInt(pair, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
test("TC-A11Y-001.3 navigation, inputs and sync status token contrast", () => {
  for (const [theme, palette] of Object.entries(tokens.color)) {
    for (const [fg, bg, limit] of [
      ["text", "background", 4.5],
      ["text", "surface", 4.5],
      ["textMutedStrong", "background", 4.5],
      ["clayText", "background", 4.5],
      ["primary", "background", 4.5],
      ["primary", "surface2", 4.5],
      ["onPrimary", "primary", 4.5],
      ["borderStrong", "surface", 3],
      ["textMutedStrong", "surface2", 4.5],
      ["primary", "surface", 4.5],
      ["clayText", "surface", 4.5],
      ["focusRing", "surface", 3],
    ]) {
      const x = luminance(palette[fg]),
        y = luminance(palette[bg]);
      const ratio = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
      assert.ok(ratio >= limit, theme + " " + fg + " on " + bg + " " + ratio);
    }
  }
});
