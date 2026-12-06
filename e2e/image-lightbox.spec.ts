import { expect, test } from "@playwright/test";

const sheet = /Gnasher the Wise/i;

for (const colorScheme of ["light", "dark"] as const) {
  test(`opens and inspects the character sheet in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/learn-and-grow/");
    const trigger = page.getByRole("link", { name: sheet });
    await trigger.scrollIntoViewIfNeeded();
    await trigger.focus();
    const originalScroll = await page.evaluate(() => window.scrollY);
    await trigger.press("Enter");

    const viewer = page.getByRole("dialog", { name: "Image viewer" });
    await expect(viewer).toBeVisible();
    await expect(viewer).toHaveAccessibleDescription(
      /Diegetic & classless growth/,
    );
    await expect(
      viewer.getByRole("button", { name: "Close image viewer" }),
    ).toBeFocused();
    await expect
      .poll(() =>
        viewer
          .getByRole("img", { name: sheet })
          .evaluate((img: HTMLImageElement) => img.naturalWidth),
      )
      .toBe(2149);
    await expect
      .poll(() =>
        viewer.evaluate(
          (dialog) => getComputedStyle(dialog, "::backdrop").backdropFilter,
        ),
      )
      .toBe("blur(5px)");

    await viewer.getByRole("button", { name: "View original size" }).click();
    const scroller = viewer.getByRole("region", { name: /Full-size image/ });
    await expect(scroller).toBeFocused();
    expect(
      await scroller.evaluate(
        (element) => element.scrollWidth > element.clientWidth,
      ),
    ).toBe(true);
    await page.keyboard.press("0");
    await expect(
      viewer.getByRole("button", { name: "View original size" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(viewer).not.toBeVisible();
    await expect(trigger).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(originalScroll);
  });
}

test("dismisses with the backdrop or close button", async ({ page }) => {
  await page.goto("/learn-and-grow/");
  const trigger = page.getByRole("link", { name: sheet });
  const viewer = page.getByRole("dialog", { name: "Image viewer" });
  await trigger.click();
  await expect(viewer).toBeVisible();
  await expect(viewer).toHaveCSS("cursor", /\/cursors\/pointer\.png/);
  await expect
    .poll(() =>
      viewer.evaluate(
        (dialog) =>
          getComputedStyle(dialog.querySelector("footer")!).animationDelay,
      ),
    )
    .toBe("0s");
  await expect
    .poll(() =>
      viewer.evaluate(
        (dialog) => getComputedStyle(dialog, "::backdrop").transitionDuration,
      ),
    )
    .toBe("0.34s");
  await viewer.click({ position: { x: 4, y: 120 } });
  await expect(viewer).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await viewer.getByRole("button", { name: "Close image viewer" }).click();
  await expect(viewer).not.toBeVisible();
});

test.describe("Touch dismissal", () => {
  test.use({ hasTouch: true, contextOptions: { reducedMotion: "reduce" } });

  test("a deliberate downward pull dismisses the viewer", async ({ page }) => {
    await page.goto("/learn-and-grow/");
    const trigger = page.getByRole("link", { name: sheet });
    await trigger.tap();
    const viewer = page.getByRole("dialog", { name: "Image viewer" });
    const image = viewer.getByRole("img", { name: sheet });
    await expect(image).toBeVisible();
    const box = (await image.boundingBox())!;
    const touch = {
      x: Math.round(box.x + box.width / 2),
      y: Math.round(box.y + box.height / 3),
    };
    const session = await page.context().newCDPSession(page);
    async function pull(distances: number[]) {
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [touch],
      });
      for (const distance of distances) {
        await session.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: touch.x, y: touch.y + distance }],
        });
      }
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    }
    await pull([25, 50, 80, 120, 0]);
    await expect(viewer).toBeVisible();
    await pull([25, 50, 80, 120]);
    await expect(viewer).not.toBeVisible();
    await expect(trigger).toBeFocused();
  });
});

test.describe("Without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("links to the full-size image without hydration", async ({ page }) => {
    await page.goto("/learn-and-grow/");
    await page.getByRole("link", { name: sheet }).click();
    await expect(page).toHaveURL(/gnasher-character-sheet.*\.webp/);
    await expect
      .poll(() =>
        page
          .getByRole("img")
          .evaluate((img: HTMLImageElement) => img.naturalWidth),
      )
      .toBe(2149);
  });
});
