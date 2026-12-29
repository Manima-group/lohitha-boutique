"""Turn heading text into one path per letter, so the needles can sew headings the owner types."""
from functools import lru_cache
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from markupsafe import Markup, escape

FONT = TTFont(Path(__file__).parent / "static/fonts/tiro-telugu-latin-400-normal.woff2")
EM, GLYPHS, CMAP = FONT["head"].unitsPerEm, FONT.getGlyphSet(), FONT.getBestCmap()
SPACING = -0.015 * EM


@lru_cache(maxsize=256)
def heading(text, name=False):
    if not text:
        return Markup("")
    # Telugu needs letter shaping, so those headings are shown as normal text without the sewing effect
    if any(ord(c) not in CMAP for c in text if not c.isspace()):
        return Markup("<h2>") + text + Markup("</h2>")
    i, words = 0, []
    for word in text.split():
        x, paths = 0, ""
        for ch in word:
            glyph = CMAP[ord(ch)]
            pen = SVGPathPen(GLYPHS, ntos=lambda v: str(round(v)))
            GLYPHS[glyph].draw(TransformPen(pen, (1000 / EM, 0, 0, -1000 / EM, x * 1000 / EM, 0)))
            paths += f'<path style="--i:{i}" d="{pen.getCommands()}"/>'
            i, x = i + 1, x + GLYPHS[glyph].width + SPACING
        w = round(x * 1000 / EM)
        words.append(f'<svg viewBox="0 -800 {w} 1060" style="width:{w / 1000}em">{paths}</svg>')
    return Markup(f'<h2 class="st{" name" if name else ""}"><span class="vh1">{escape(text)}</span><span class="ltr" aria-hidden="true">{" ".join(words)}</span></h2>')
