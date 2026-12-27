"""Lay out the two outline faces for the streamliner emblem.

Run with the regular Alfa Slab One and Racing Sans One TTFs in the directory
passed as the first argument. No font software is fetched by this script.
"""
from pathlib import Path
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

root = Path(__file__).resolve().parent.parent
fonts = Path(sys.argv[1])


def word(path, letters, left, baseline, width, height, skew, tracking):
    font = TTFont(fonts / path)
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    shapes = [glyphs[cmap[ord(ch)]] for ch in letters]
    scale = width / (sum(g.width for g in shapes) + (len(letters)-1)*tracking)
    cap = font["OS/2"].sCapHeight
    pen = SVGPathPen(glyphs, ntos=lambda v: str(round(v, 1)).removesuffix('.0'))
    for g in shapes:
        g.draw(TransformPen(pen, (scale,0,skew*height/cap,-height/cap,left,baseline)))
        left += (g.width + tracking)*scale
    return pen.getCommands()


top = word("AlfaSlabOne-Regular.ttf", "ORCHARD", 70, 158, 644, 104, .116, -4)
base = word("RacingSansOne-Regular.ttf", "OVERDRIVE", 39, 270, 705, 110, -.025, 7)
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 790 340" role="img" aria-label="Orchard Overdrive">
<defs>
 <linearGradient id="cream" x2="0" y2="1"><stop stop-color="#fffdec"/><stop offset=".57" stop-color="#fff6ce"/><stop offset="1" stop-color="#ffdb85"/></linearGradient>
 <linearGradient id="citrus" x2="0" y2="1"><stop stop-color="#ffb33f"/><stop offset=".49" stop-color="#ff723d"/><stop offset="1" stop-color="#f54429"/></linearGradient>
 <path id="top" d="{top}"/><path id="base" d="{base}"/>
 <g id="type"><use xlink:href="#top"/><use xlink:href="#base"/></g>
</defs>
<g transform="rotate(-4 395 170)" stroke-linejoin="round" stroke-linecap="round">
 <g fill="#0e3541" stroke="#0e3541" stroke-width="21">
 <use xlink:href="#type" transform="translate(-5 16)"/>
 <use xlink:href="#type" transform="translate(-3 9)"/>
 <use xlink:href="#type"/>
 <path d="M20 139h75l-5 12H48zM35 116h54l-6 10zM759 170h-35l3 18z"/>
 </g>
 <use xlink:href="#top" fill="url(#cream)" stroke="#173940" stroke-width="4" transform="translate(0 -3)"/>
 <use xlink:href="#base" fill="#9d2620" stroke="#0e3541" stroke-width="11" transform="translate(-1 6)"/>
 <use xlink:href="#base" fill="url(#citrus)" stroke="#fff3c5" stroke-width="5"/>
 <path d="M7 133l69 -1 -4 12 -38 -3zM18 110l55 1 -2 10zM694 282l-549 3 532 5z" fill="#ffda7d"/>
 <path d="M115 55Q95 21 58 26Q63 56 115 55Q121 21 163 14Q155 54 115 55" stroke="#0e3541" fill="#67ad4f" stroke-width="11"/>
 <path d="M116 53Q99 23 61 28Q93 28 116 53M117 50Q125 24 158 17Q129 32 117 50" fill="#d4db69"/>
 <path d="M118 52Q126 37 147 30M107 49L82 36" stroke="#214e3e" fill="none" stroke-width="4"/>
 <path d="M748 95l5 13 13 5 -13 5 -5 14 -4 -14 -13 -5 13 -5zM27 245l4 12 10 3 -10 5 -4 11 -3 -11 -12 -5 12 -3z" fill="#fff9d5"/>
</g></svg>'''
(root / 'docs/assets/wordmark.svg').write_text(svg)
