"""Adds the peso sign to Atkinson Hyperlegible Next and Passion One, which have none.

The sign is the font's own P with two short bars on each side. The bars stop at the letter, because
bars through the middle fill in at small bold sizes. The changed fonts keep their licence, the SIL
Open Font License, which is saved next to them.

Run from the project folder:  pip install fonttools brotli  &&  python scripts/add-peso-sign.py
"""

from pathlib import Path
from shutil import copyfile

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Subsetter
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "node_modules/@expo-google-fonts/atkinson-hyperlegible-next"
APP_FONTS = ROOT / "apps/mobile/assets/fonts"  # whole fonts: phones cannot mix two fonts in one text
WEB_FONTS = ROOT / "apps/web/src/app/fonts"  # the sign alone: browsers fetch it only for prices

# weight: (source folder, bar thickness, gap between the bars)
WEIGHTS = {400: ("400Regular", 56, 56), 600: ("600SemiBold", 68, 54), 700: ("700Bold", 78, 52)}

# The headlines. With our sign in it, the font may not be called Passion any more.
HEADLINES = ROOT / "node_modules/@fontsource/passion-one"

PESO, GLYPH = 0x20B1, "uni20B1"
REACH = 56  # how far the bars stick out on each side
SIDE = 18  # empty space before the bars; a little more follows, so the sign never touches a digit


def add_peso_sign(font: TTFont, thickness: int, gap: int) -> None:
    pen = DecomposingRecordingPen(font.getGlyphSet())
    font.getGlyphSet()["P"].draw(pen)
    closed = pen.value.index(("closePath", ()))
    points = lambda part: [point for _, args in part for point in args]
    outer, bowl = points(pen.value[:closed]), points(pen.value[closed:])
    shift = REACH + SIDE - min(x for x, _ in outer)
    left, right = REACH + SIDE, max(x for x, _ in outer) + shift
    middle = (min(y for _, y in bowl) + max(y for _, y in bowl)) / 2

    sign = TTGlyphPen(None)
    for command, args in pen.value:
        getattr(sign, command)(*[(x + shift, y) for x, y in args])
    for bottom in (round(middle - gap / 2 - thickness), round(middle + gap / 2)):
        for start, end in ((left - REACH, left + 20), (right - 62, right + REACH)):
            top = bottom + thickness
            sign.moveTo((start, bottom))
            for corner in ((start, top), (end, top), (end, bottom)):
                sign.lineTo(corner)
            sign.closePath()

    glyph = sign.glyph()
    glyph.flags[0] |= 0x40  # the bars overlap the letter; this asks the renderer to join them cleanly
    font.setGlyphOrder([*font.getGlyphOrder(), GLYPH])
    font["glyf"][GLYPH] = glyph
    font["hmtx"][GLYPH] = (right + REACH + SIDE + 6, SIDE)
    for table in font["cmap"].tables:
        if table.isUnicode():
            table.cmap[PESO] = GLYPH


def save_sign(font: TTFont, name: str) -> None:
    subsetter = Subsetter()
    subsetter.populate(unicodes=[PESO])
    subsetter.subset(font)
    font.flavor = "woff2"
    font.save(WEB_FONTS / f"{name}.woff2")


for weight, (folder, thickness, gap) in WEIGHTS.items():
    font = TTFont(SOURCE / folder / f"AtkinsonHyperlegibleNext_{folder}.ttf")
    add_peso_sign(font, thickness, gap)
    font.save(APP_FONTS / f"AtkinsonHyperlegibleNext-{weight}.ttf")

    save_sign(font, f"peso-{weight}")

font = TTFont(HEADLINES / "files/passion-one-latin-700-normal.woff2")
add_peso_sign(font, 84, 44)
for record in font["name"].names:
    if record.nameID in (1, 3, 4, 6, 16):  # every kind of name; the copyright and the licence stay
        record.string = "PharmaLHeadline"
font.flavor = None
font.save(APP_FONTS / "PharmaLHeadline.ttf")
save_sign(font, "peso-headline")

for folder in (APP_FONTS, WEB_FONTS):
    copyfile(SOURCE / "LICENSE_FONT", folder / "OFL.txt")
    copyfile(HEADLINES / "LICENSE", folder / "OFL-headline.txt")
print("Fonts written to", APP_FONTS.relative_to(ROOT), "and", WEB_FONTS.relative_to(ROOT))
