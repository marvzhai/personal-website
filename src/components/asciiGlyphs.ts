// Glyph set and pre-rendered atlas shared by the hero field and the figures.
export const RAMP = " .:-=+*#%@"; // sparse -> dense
export const EXTRA = "/\\|-_:;',!"; // thin strokes, only used while scrambling
export const GLYPHS = RAMP + EXTRA;

/* One row of glyphs, one per cell, each drawn in color(i). Index 0 (space) is left blank.
   Cell sizes are rounded to whole device pixels so cells tile without seams. */
export function buildGlyphAtlas(opts: {
  cellW: number;
  cellH: number;
  dpr: number;
  color: (glyphIndex: number) => string;
}) {
  const cwD = Math.round(opts.cellW * opts.dpr);
  const chD = Math.round(opts.cellH * opts.dpr);
  const atlas = document.createElement("canvas");
  atlas.width = cwD * GLYPHS.length;
  atlas.height = chD;
  const c = atlas.getContext("2d");
  if (c) {
    const fam = getComputedStyle(document.body).getPropertyValue("--font-dm-mono").trim();
    c.font = `${chD}px ${fam ? fam + ", " : ""}ui-monospace, monospace`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let i = 1; i < GLYPHS.length; i++) {
      c.fillStyle = opts.color(i);
      c.fillText(GLYPHS[i], i * cwD + cwD / 2, chD / 2);
    }
  }
  return { atlas, cwD, chD };
}
