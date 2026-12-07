import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const previews = [
  ["Loudmouth Looter", "inline-comments.html", "color", "rgb(185, 28, 28)"],
  ["Zaduma", "zaduma-inline-comments.html", "font-weight", "700"],
] as const;

for (const [name, filename, property, value] of previews) {
  test(`${name} preview supports inline replies and responses from a reader’s website`, async ({
    page,
  }) => {
    const file = new URL("../docs/design/" + filename, import.meta.url);
    await page.setContent(readFileSync(file, "utf8"));
    const discussion = page.getByRole("region", { name: "Comments" });
    const reply = discussion.getByRole("link", {
      name: "Reply from example.org",
    });
    await expect(reply).toBeVisible();
    const author = discussion.getByRole("heading", {
      name: "Piotr",
      exact: true,
    });
    await expect(author).toHaveCSS(property, value);
    await expect(discussion.getByText("Author", { exact: true })).toHaveCount(
      0,
    );

    await discussion
      .getByRole("button", { name: "Hide replies to Mira" })
      .click();
    await expect(reply).toBeHidden();
    await discussion
      .getByRole("button", { name: "Show 2 replies to Mira" })
      .click();
    await expect(reply).toBeVisible();

    await discussion
      .getByText("Respond on your own website", { exact: true })
      .click();
    const external = discussion.getByRole("form", {
      name: "Respond on your own website",
    });
    await external
      .getByLabel("Response URL")
      .fill("https://example.org/response");
    await external.getByRole("button", { name: "Submit link" }).click();
    await expect(external.getByRole("status")).toContainText(
      "This preview simulates",
    );

    await discussion.getByRole("button", { name: "Reply to Mira" }).click();
    const native = discussion.getByRole("form", { name: "Reply to Mira" });
    await native.getByLabel("Name", { exact: true }).fill("Reader");
    await native
      .getByLabel("Reply", { exact: true })
      .fill("**A native reply.**");
    await native.getByRole("button", { name: "Add reply to preview" }).click();
    await expect(
      discussion.getByText("A native reply.", { exact: true }),
    ).toBeVisible();
  });
}
