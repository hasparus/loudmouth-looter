import { expect, test } from "@playwright/test";

test("Write Music stays aligned through Cursor Party's scroll update", async ({
  page,
}) => {
  await page.route(
    "https://cursor-party.hasparus.workers.dev/cursors.js",
    (route) =>
      route.fulfill({
        contentType: "text/javascript",
        body: `window.addEventListener("scroll", () => {
          CSS.highlights.clear();
          CSS.highlights.set("highlight-party", new Highlight());
        });`,
      }),
  );
  await page.goto("/why-dragon/");
  await page.getByRole("button", { name: "Open command palette" }).click();
  await expect(
    page.getByRole("option", { name: "/write-music" }),
  ).toBeVisible();
  await page.keyboard.press("Alt+m");
  await expect(page.getByRole("dialog")).not.toBeVisible();

  const sentence = "I need something accessible, fast and small.";
  const paragraph = page.getByText(sentence, { exact: true });
  await paragraph.scrollIntoViewIfNeeded();
  const readHighlight = () =>
    paragraph.evaluate((element) => {
      for (const [name, highlight] of CSS.highlights) {
        if (!name.startsWith("write-music-")) continue;
        for (const range of highlight) {
          if (
            !(range instanceof Range) ||
            !element.contains(range.startContainer)
          )
            continue;
          return {
            text: range.toString(),
            top: range.getBoundingClientRect().top,
            scrollY: window.scrollY,
          };
        }
      }
      return null;
    });
  await expect.poll(readHighlight).not.toBeNull();
  const before = (await readHighlight())!;
  await page.evaluate(() => {
    CSS.highlights.set("stale-highlight", new Highlight());
  });

  await page.mouse.wheel(0, 100);
  await expect
    .poll(() => page.evaluate(() => CSS.highlights.has("stale-highlight")))
    .toBe(false);
  const after = await readHighlight();
  expect(after?.text).toBe(sentence);
  expect(await page.evaluate(() => CSS.highlights.has("highlight-party"))).toBe(
    true,
  );
  const distance = after!.scrollY - before.scrollY;
  expect(distance).toBeGreaterThan(0);
  expect(before.top - after!.top).toBeCloseTo(distance, 0);

  await page.keyboard.press("Alt+m");
  await expect.poll(readHighlight).toBeNull();
});
