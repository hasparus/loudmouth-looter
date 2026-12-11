import { expect, test } from "@playwright/test";

import { INITIALS } from "../src/rootring/initials";

test("all ten Alembic initials update both artwork sizes", async ({ page }) => {
  await page.goto("/design/rootring/");
  await expect(page.locator("[data-initial-gallery]")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await expect(
    page.getByRole("button", { name: /^Try initial /u }),
  ).toHaveCount(10);
  await expect(page.getByText("Library", { exact: true })).toHaveCount(4);
  await expect(
    page.getByText("Generated in Alembic", { exact: true }),
  ).toHaveCount(6);

  for (const [index, option] of INITIALS.entries()) {
    const choice = page.getByRole("button", {
      name: `Try initial ${index + 1}: ${option.label}`,
      exact: true,
    });
    await choice.click();
    await expect(choice).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("region", { name: option.label, exact: true }),
    ).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`initial=${option.id}`, "u"));
    if (option.avaraSrc) {
      await page
        .getByRole("checkbox", { name: "Use Avara L", exact: true })
        .uncheck();
    }

    for (const format of ["banner", "brick"] as const) {
      const image = page.locator(
        `[data-export="${format}"] img[src^="/rootring/initials/"]`,
      );
      await expect(image).toHaveAttribute("src", option.src);
      await image.evaluate(async (element) => {
        if (!(element instanceof HTMLImageElement))
          throw new Error("Expected initial image");
        await element.decode();
      });
    }
  }
});

test("a chosen initial survives reload through the URL", async ({ page }) => {
  await page.goto("/design/rootring/?initial=roman-quatrefoil");
  const selected = page.getByRole("button", {
    name: "Try initial 9: Roman quatrefoil",
    exact: true,
  });
  await expect(selected).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(selected).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-initial-gallery]")).toHaveAttribute(
    "data-selected-initial",
    "roman-quatrefoil",
  );
});

test("Wiggly can swap only its letter to Avara and persist that choice", async ({
  page,
}) => {
  await page.goto("/design/rootring/?initial=wiggly");
  await expect(page.locator("[data-initial-gallery]")).toHaveAttribute(
    "data-ready",
    "true",
  );
  const control = page.getByRole("checkbox", {
    name: "Use Avara L",
    exact: true,
  });
  await expect(control).toBeChecked();
  const initial = page.locator(
    '[data-export="banner"] img[src^="/rootring/initials/"]',
  );
  await expect(initial).toHaveAttribute(
    "src",
    "/rootring/initials/wiggly-avara.svg",
  );
  await control.uncheck();
  await expect(initial).toHaveAttribute("src", "/rootring/initials/wiggly.svg");
  await page.reload();
  await expect(control).not.toBeChecked();
  await expect(initial).toHaveAttribute("src", "/rootring/initials/wiggly.svg");
  await control.check();
  await expect(initial).toHaveAttribute(
    "src",
    "/rootring/initials/wiggly-avara.svg",
  );
  await expect(page).toHaveURL(/letter=avara/u);
});

test("wordmark sits no farther from the initial than the portrait", async ({
  page,
}) => {
  await page.goto("/design/rootring/?initial=wiggly");
  await expect(page.locator("[data-initial-gallery]")).toHaveAttribute(
    "data-ready",
    "true",
  );
  const gaps = await page
    .locator("[data-export]")
    .evaluateAll(async (artworks) => {
      await document.fonts.ready;
      return artworks.map((artwork) => {
        const image = artwork.querySelector<HTMLImageElement>(
          'img[src^="/rootring/initials/"]',
        );
        const portrait = artwork.querySelector<HTMLImageElement>(
          'img[src="/og-default.webp"]',
        )?.parentElement;
        const spans = artwork.querySelectorAll<HTMLElement>(
          'div[aria-hidden="true"] > span',
        );
        const context = document.createElement("canvas").getContext("2d");
        if (!image?.naturalWidth || !portrait || spans.length !== 2 || !context)
          throw new Error("Expected loaded artwork and wordmark");
        const imageBox = image.getBoundingClientRect();
        const scale = Math.min(
          imageBox.width / image.naturalWidth,
          imageBox.height / image.naturalHeight,
        );
        const initialRight =
          imageBox.left + (imageBox.width + image.naturalWidth * scale) / 2;
        const ink = [...spans].map((span) => {
          const style = getComputedStyle(span);
          context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
          context.letterSpacing = style.letterSpacing;
          const metrics = context.measureText(span.textContent ?? "");
          const box = span.getBoundingClientRect();
          return {
            left: box.left - metrics.actualBoundingBoxLeft,
            right: box.left + metrics.actualBoundingBoxRight,
          };
        });
        return {
          format: artwork.dataset.export,
          initialGap: Math.min(...ink.map((box) => box.left)) - initialRight,
          portraitGap:
            portrait.getBoundingClientRect().left -
            Math.max(...ink.map((box) => box.right)),
        };
      });
    });
  expect(gaps).toHaveLength(2);
  for (const gap of gaps) {
    expect(gap.initialGap, `${gap.format}: clear of initial`).toBeGreaterThan(
      0,
    );
    expect(
      gap.portraitGap,
      `${gap.format}: more room before portrait`,
    ).toBeGreaterThanOrEqual(gap.initialGap);
  }
});

test("print finish remains independently switchable", async ({ page }) => {
  await page.goto("/design/rootring/");
  await expect(page.locator("[data-initial-gallery]")).toHaveAttribute(
    "data-ready",
    "true",
  );
  const control = page.getByRole("checkbox", {
    name: "Preview print finish",
    exact: true,
  });
  await control.uncheck();
  await expect(page.locator('[data-export="banner"]')).toHaveCSS(
    "filter",
    "none",
  );
  await expect(page.locator('[data-export="brick"]')).toHaveCSS(
    "filter",
    "none",
  );
  await control.check();
  await expect(page.locator('[data-export="banner"]')).not.toHaveCSS(
    "filter",
    "none",
  );
});
