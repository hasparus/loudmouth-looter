# Rootring initial studies

Ten actual Alembic outputs to compare in Solid-rendered Rootring artwork: four
unchanged library SVGs and six PNGs captured from Alembic's own free Generated
mode. The rejected reconstructed initial has been removed. The selected Wiggly
design now has a faithful Avara L adaptation.

## Compare

```sh
bun run dev
```

Open [localhost:4321/design/rootring/](http://localhost:4321/design/rootring/).
Click any numbered initial to update the enlarged banner and both native-size
previews. Library and generated designs are labeled separately. The selected ID
stays in the URL, e.g. `?initial=wiggly`, and survives reload. For Wiggly, “Use
Avara L” switches between the original and the adapted cutout; `letter=avara` or
`letter=original` also survives reload.

All options keep the same composition, type and print settings. The checkbox
compares the print finish on/off. Choosing a preview does not overwrite PNGs on
disk.

## Export a selection

With the server running:

```sh
bun run generate:rootring-initial
ROOTRING_INITIAL=wiggly ROOTRING_LETTER=avara bun run export:rootring
# Export the untouched original for comparison:
ROOTRING_INITIAL=wiggly ROOTRING_LETTER=original bun run export:rootring
```

Omit both selection variables for the default: Wiggly with the Avara L.
`ROOTRING_BASE_URL` selects another server. Install Chromium with
`bunx playwright install chromium` if needed.

The exporter waits for selection hydration, fonts, decoded images and shader
draws; verifies exact dimensions, unique filters, toggle behavior and runtime
errors; then writes:

- [`public/rootring/banner.png`](../../public/rootring/banner.png): **468×60**.
- [`public/rootring/brick.png`](../../public/rootring/brick.png): **88×31**.
- [`preview.png`](preview.png): the complete comparison page.

## Optical spacing

Measured at native size after fonts load, from the fitted initial image edge to
the actual wordmark ink, then from the wordmark ink to the portrait edge. Text
moved 3px left in the banner and 1px left in the brick; the banner tagline
follows the wordmark.

| Format | Initial → text, before / after | Text → portrait, before / after |
| ------ | ------------------------------ | ------------------------------- |
| Banner | 7.1px / 4.1px                  | 5.1px / 8.1px                   |
| Brick  | 2.3px / 1.3px                  | 0.6px / 1.6px                   |

Both now keep the wordmark closer to the initial than to the portrait. The
spacing regression checks use loaded font ink metrics, letter spacing, and the
contained image dimensions rather than invisible span padding.

## Source

- [`initials.tsx`](../../src/rootring/initials.tsx): ten choices and provenance
  links.
- [`InitialGallery.tsx`](../../src/rootring/InitialGallery.tsx): live picker and
  URL state.
- [`RootringArtwork.tsx`](../../src/rootring/RootringArtwork.tsx): shared
  composition with the selected initial image.
- [`generate-wiggly-avara.mjs`](../../.github/scripts/generate-wiggly-avara.mjs):
  reproducible vector adaptation. Reads Wiggly and the actual Avara Black TTF,
  retains all 419 ornament contours, and overlays the enlarged black Avara
  outline with its optically offset white cutout. OpenType parsing runs only
  during regeneration, not in the browser.
- [`RootringArtwork.module.css`](../../src/rootring/RootringArtwork.module.css):
  exact-size type, spacing and portrait crops.
- [`public/rootring/initials/`](../../public/rootring/initials/): untouched
  source SVGs and PNGs.
- [`initials-provenance.json`](initials-provenance.json): source hashes,
  captured presets and seeds.
- [`Parchment.tsx`](../../src/rootring/Parchment.tsx): independently implemented
  static paper shader.
- [`PrintFinish.tsx`](../../src/rootring/PrintFinish.tsx): gentle 8×8 Bayer
  finish, much lighter on the brick.

Avara, the woodland image, the borderless brick and its right-edge portrait
remain fixed while comparing letterforms. The route is unlisted, `noindex`, and
excluded from the sitemap. See [SOURCES.md](SOURCES.md) for reuse caveats.

## Verification

```sh
bun run build
bunx playwright test e2e/rootring-initials.spec.ts --workers=2
```

The tests exercise all ten choices in both sizes, the Wiggly/Avara switch, URL
reload persistence, optical spacing and print-toggle behavior on desktop and
mobile. Static preview routes use a trailing slash.
