// @ts-check
import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";
import sharp from "sharp";

const root = fileURLToPath(new URL("../../", import.meta.url));
const baseURL = process.env.ROOTRING_BASE_URL ?? "http://localhost:4321";
const output = join(root, "public/rootring");
const assets = [
  { name: "banner", width: 468, height: 60 },
  { name: "brick", width: 88, height: 31 },
];
const temporary = await mkdtemp(join(tmpdir(), "rootring-"));
const browser = await chromium.launch();

try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    colorScheme: "light",
  });
  /** @type {string[]} */
  const runtimeErrors = [];
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  const url = new URL("/design/rootring/", baseURL);
  const requestedInitial = process.env.ROOTRING_INITIAL;
  if (requestedInitial) url.searchParams.set("initial", requestedInitial);
  const requestedLetter = process.env.ROOTRING_LETTER;
  if (requestedLetter) {
    assert.ok(
      ["avara", "original"].includes(requestedLetter),
      "ROOTRING_LETTER must be avara or original",
    );
    url.searchParams.set("letter", requestedLetter);
  }
  const response = await page.goto(url.href);
  assert.equal(
    response?.status(),
    200,
    "The Rootring preview must be available",
  );
  const gallery = page.locator('[data-initial-gallery][data-ready="true"]');
  await gallery.waitFor();
  const selectedInitial = await gallery.getAttribute("data-selected-initial");
  const letterForm = await gallery.getAttribute("data-letter-form");
  if (requestedLetter)
    assert.equal(
      letterForm,
      requestedLetter,
      "The selected initial does not support this letter form",
    );
  if (requestedInitial)
    assert.equal(
      selectedInitial,
      requestedInitial,
      "Unknown initial selection",
    );
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images].map(async (image) => {
        await image.decode();
      }),
    );
    if (
      !document.fonts.check('900 28px "Avara"') ||
      !document.fonts.check('400 12px "Crimson Text"')
    ) {
      throw new Error("The blog fonts did not load");
    }
  });
  await page.locator("[data-export]").first().waitFor();
  assert.equal(await page.locator("[data-export]").count(), assets.length);
  await page.waitForFunction(() => {
    const surfaces = [...document.querySelectorAll("canvas")];
    return (
      surfaces.length > 0 &&
      surfaces.every((surface) => surface.dataset.parchmentStatus !== "pending")
    );
  });
  const parchment = await page
    .locator("canvas[data-parchment-status]")
    .evaluateAll((surfaces) =>
      surfaces.map((surface) => ({
        status: surface.dataset.parchmentStatus,
        error: surface.dataset.parchmentError,
      })),
    );
  assert.ok(
    parchment.every((surface) => surface.status === "ready"),
    `Parchment requires WebGL for export: ${JSON.stringify(parchment)}`,
  );
  await page.addStyleTag({
    content: "astro-dev-toolbar { display: none !important; }",
  });

  for (const asset of assets) {
    const artwork = page.locator(`[data-export="${asset.name}"]`);
    const bounds = await artwork.boundingBox();
    assert.equal(bounds?.width, asset.width, `${asset.name}: CSS width`);
    assert.equal(bounds?.height, asset.height, `${asset.name}: CSS height`);
    const path = join(temporary, `${asset.name}.png`);
    const originalStyle = await artwork.getAttribute("style");
    await artwork.evaluate((element) => {
      Object.assign(element.style, {
        position: "fixed",
        inset: "0 auto auto 0",
        zIndex: "1000",
      });
    });
    try {
      await artwork.screenshot({ path, animations: "disabled", scale: "css" });
    } finally {
      await artwork.evaluate((element, style) => {
        if (style === null) element.removeAttribute("style");
        else element.setAttribute("style", style);
      }, originalStyle);
    }
    const metadata = await sharp(path).metadata();
    assert.equal(metadata.width, asset.width, `${asset.name}: PNG width`);
    assert.equal(metadata.height, asset.height, `${asset.name}: PNG height`);
    assert.equal(metadata.format, "png");
  }
  assert.deepEqual(
    runtimeErrors,
    [],
    "The preview must have no runtime errors",
  );

  await mkdir(output, { recursive: true });
  for (const asset of assets) {
    await copyFile(
      join(temporary, `${asset.name}.png`),
      join(output, `${asset.name}.png`),
    );
    process.stdout.write(
      `${asset.name}.png · ${asset.width}×${asset.height} · ${selectedInitial} (${letterForm})\n`,
    );
  }
  const filterIds = await page
    .locator("filter")
    .evaluateAll((filters) => filters.map((filter) => filter.id));
  assert.equal(
    new Set(filterIds).size,
    filterIds.length,
    "Each artwork needs its own print filter",
  );
  const printControl = page.getByRole("checkbox", {
    name: /Preview print finish/u,
  });
  await printControl.uncheck();
  assert.ok(
    await page
      .locator("[data-format]")
      .evaluateAll((artworks) =>
        artworks.every(
          (artwork) => getComputedStyle(artwork).filter === "none",
        ),
      ),
    "The print-finish preview must switch off",
  );
  await printControl.check();
  assert.ok(
    await page
      .locator("[data-format]")
      .evaluateAll((artworks) =>
        artworks.every(
          (artwork) => getComputedStyle(artwork).filter !== "none",
        ),
      ),
    "The print-finish preview must switch on",
  );
  assert.deepEqual(
    runtimeErrors,
    [],
    "The preview controls must have no runtime errors",
  );
  await page.screenshot({
    path: join(root, "assets/rootring/preview.png"),
    fullPage: true,
    animations: "disabled",
    scale: "css",
  });
} finally {
  await browser.close();
  await rm(temporary, { recursive: true, force: true });
}
