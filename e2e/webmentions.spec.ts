import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

import type { PublicComment } from "../src/lib/comments/config";

test("the wireframe supports inline replies and responses from a reader's website", async ({
  page,
}) => {
  const file = new URL("../docs/design/inline-comments.html", import.meta.url);
  await page.setContent(readFileSync(file, "utf8"));
  const discussion = page.getByRole("region", { name: "Comments" });
  const reply = discussion.getByRole("link", {
    name: "Reply from example.org",
  });
  await expect(reply).toBeVisible();

  await discussion
    .getByRole("button", { name: "Hide replies to Mira" })
    .click();
  await expect(reply).toBeHidden();
  await discussion
    .getByRole("button", { name: "Show 2 replies to Mira" })
    .click();
  await expect(reply).toBeVisible();
  await expect(
    discussion.getByRole("link", { name: "Mention from example.com" }),
  ).toBeVisible();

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
  await native.getByLabel("Reply", { exact: true }).fill("**A native reply.**");
  await native.getByRole("button", { name: "Add reply to preview" }).click();
  await expect(
    discussion.getByText("A native reply.", { exact: true }),
  ).toBeVisible();
});

test("the enabled post uses one discussion and advertises the receiver", async ({
  page,
}) => {
  const post = "https://lol.haspar.us/why-dragon/";
  const rootId = "11111111-1111-4111-8111-111111111111";
  const rootUrl = "https://lol.haspar.us/comments/" + rootId;
  const externalUrl = "https://example.org/response";
  const entries: PublicComment[] = [
    {
      id: rootId,
      parentId: null,
      name: "Mira",
      html: "<p>Playtest notes.</p>",
      createdAt: "2026-07-08T10:00:00Z",
      sourceUrl: rootUrl,
      targetUrl: post,
      external: false,
      kind: "reply",
      authorUrl: null,
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      parentId: rootId,
      name: "Reader",
      html: "<p>My playtest.</p>",
      createdAt: "2026-07-09T10:00:00Z",
      sourceUrl: externalUrl,
      targetUrl: rootUrl,
      external: true,
      kind: "reply",
      authorUrl: "https://example.org/",
    },
  ];
  await page.route("**/api/comments?**", async (route) => {
    await route.fulfill({ json: { comments: entries } });
  });
  await page.route("**/api/webmention", async (route) => {
    expect(
      new URLSearchParams(route.request().postData() ?? "").get("target"),
    ).toBe(post);
    await route.fulfill({ status: 200, body: "Webmention verified." });
  });
  await page.goto("/why-dragon/");
  const discussion = page.getByRole("region", { name: "Comments" });
  test.skip(
    (await discussion.count()) === 0,
    "The default static build has comments disabled",
  );
  await expect(page.locator('link[rel="webmention"]')).toHaveAttribute(
    "href",
    "/api/webmention",
  );
  await discussion.scrollIntoViewIfNeeded();
  await expect(
    discussion.getByRole("link", { name: "Comment permalink" }),
  ).toHaveAttribute("href", rootUrl);
  await expect(
    discussion.getByRole("link", { name: "Reply from example.org" }),
  ).toHaveAttribute("href", externalUrl);
  await discussion
    .getByRole("button", { name: "Respond on your own website" })
    .click();
  const form = discussion.getByRole("form", {
    name: "Respond on your own website",
  });
  await form.getByLabel("Response URL").fill(externalUrl);
  await form.getByRole("button", { name: "Submit link" }).click();
  await expect(form.getByRole("status")).toContainText("held for review");
});
