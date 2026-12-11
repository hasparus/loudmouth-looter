# Alembic initial provenance

## Four static library designs

Alembic's deployed ornamental registry has four L designs, not ten. The local
SVGs are unchanged copies with original outlines and viewBoxes.

| Choice             | Source                                              |
| ------------------ | --------------------------------------------------- |
| 1 · Filled         | https://alembic.space/dropcaps/filled/glyphs/L.svg  |
| 2 · Floral         | https://alembic.space/dropcaps/floral/glyphs/L.svg  |
| 3 · Floral squares | https://alembic.space/dropcaps/floral-squares/L.svg |
| 4 · Wiggly         | https://alembic.space/dropcaps/wiggly/glyphs/L.svg  |

Registry evidence:
https://alembic.space/_next/static/chunks/5085-54b5e34cdb54fddb.js,
module 50433. The ornamental “style” disclosure adjusts typography and color,
not additional outlines.

## Six outputs generated inside Alembic

These are actual PNG outputs captured from `.drop-cap-generated img` in
https://alembic.space/editor?dev=1, not locally reconstructed designs or
recolors. Generation was free/local and anonymous, with no paid credits or
publishing.

| Choice | Composition               | Seed   |
| ------ | ------------------------- | ------ |
| 5      | Blackletter floral circle | 405135 |
| 6      | Uncial floral square      | 932461 |
| 7      | Blackletter floral shield | 481946 |
| 8      | Swash floral arch         | 519020 |
| 9      | Roman floral quatrefoil   | 288783 |
| 10     | Cursive foliate, unframed | 472568 |

The original transparent PNG files are unchanged. The gallery labels them
Generated rather than Library. Presets, native renderer parameters, source URLs
and SHA-256 hashes are saved in
[`initials-provenance.json`](initials-provenance.json).

The UI's roll action is random and exposes no seed-entry field. Filters alone
will not reproduce these exact images; the saved originals are the source of
truth. No Alembic generator code is implemented or copied here.

The earlier user screenshot remains in `initial-reference.png` for historical
reference. The rejected custom letter-and-foliage reconstruction is not used.

## Wiggly with Avara's L

`public/rootring/initials/wiggly-avara.svg` is a requested adaptation of
choice 4. The original `wiggly.svg` remains unchanged.

Wiggly is a font-derived static glyph, not a procedural generator.
`.github/scripts/generate-wiggly-avara.mjs` verifies the original source hash,
identifies its letter cutout (contour 371, signed area 45020), and retains the
other 419 ornament contours verbatim. It reads the actual L from
`assets/og/Avara-Black.ttf`, uniformly fits the full glyph bounds to the
original 521-unit letter height, centers it with a 20-unit optical shift to the
left, and uses that vector outline as a new transparent knockout. The horizontal
shift is approximately 1.5px in the banner. A 28-unit black outline enlarges the
dark letter by 14 units on each side, while the white knockout sits 12 units
lower (about 1.8px in the enlarged preview). This leaves a dark border around
the actual Avara letterform. The mask and dark outline cover ornament at the
letter edge but do not move or regenerate its contours.

The result keeps the source viewBox, border and decoration. It embeds the actual
font outline, not an approximation or rasterized letter. Avara is SIL Open Font
License 1.1; its existing license is in `public/fonts/Avara-OFL.txt`.
`opentype.js` and its type declarations are development-only tools. The
generated SVG needs no font-parser runtime.

The gallery defaults to this adaptation and provides an explicit original/Avara
toggle for direct comparison. The ten source studies remain original Alembic
outputs.

## Reuse

No asset-specific license is embedded in the SVGs or PNGs, and no new license
grant is claimed. These files are local design studies requested by the user.
Confirm artwork/output and underlying font reuse terms before public release.

## Fixed composition and effects

The woodland illustration is the repository's existing `public/og-default.webp`;
its rights and attribution obligations remain unchanged. Avara and Crimson Text
retain their existing font licenses. Generated PNGs carry their own baked
letterforms and need no extra runtime fonts.

The independently implemented parchment mechanism was informed by Alembic's
procedural paper, not copied from its unlicensed application source. The print
finish uses standard ordered Bayer dithering and native SVG primitives, with
Paper Design's image-dithering examples as visual references:

- https://shaders.paper.design/image-dithering
- https://shaders.paper.design/halftone-dots
- https://shaders.paper.design/halftone-cmyk

Neither Alembic's renderer nor a Paper Design runtime package is installed.
Letterform comparison changes only the initial image, not type, portrait crop or
print parameters.
