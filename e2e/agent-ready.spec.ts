import { expect, test } from "@playwright/test";

import { SITE_BLURB, SITE_NAME } from "../src/lib/siteMeta";

test.describe("agent-ready endpoints", () => {
  test("/robots.txt allows AI bots and links to sitemap", async ({
    request,
  }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    const body = await res.text();

    expect(body).toMatch(
      /^User-agent: \*\nContent-Signal: search=yes, ai-input=yes, ai-train=yes\nAllow: \//m,
    );

    const bots = [
      "GPTBot",
      "ClaudeBot",
      "ClaudeUser",
      "PerplexityBot",
      "Google-Extended",
      "CCBot",
      "Applebot-Extended",
      "Bytespider",
      "Amazonbot",
    ];
    for (const bot of bots) {
      expect(body).toContain(`User-agent: ${bot}`);
    }

    expect(body).toContain(
      "Content-Signal: search=yes, ai-input=yes, ai-train=yes",
    );
    expect(body).toMatch(/^Sitemap: https?:\/\/.+\/sitemap-index\.xml$/m);
  });

  test("/sitemap-index.xml is emitted and references a sitemap", async ({
    request,
  }) => {
    const res = await request.get("/sitemap-index.xml");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain("<sitemapindex");
    expect(body).toMatch(/<loc>[^<]+sitemap-\d+\.xml<\/loc>/);
  });

  test("/rss.xml uses site metadata and canonical URLs from the build", async ({
    page,
    request,
  }) => {
    const [rssResponse, sitemapResponse] = await Promise.all([
      request.get("/rss.xml"),
      request.get("/sitemap-index.xml"),
    ]);
    expect(rssResponse.status()).toBe(200);
    expect(sitemapResponse.status()).toBe(200);

    const feed = await page.evaluate(
      ({ rssXml, sitemapXml }) => {
        const parser = new DOMParser();
        const rss = parser.parseFromString(rssXml, "application/xml");
        const sitemap = parser.parseFromString(sitemapXml, "application/xml");
        return {
          rssError: rss.querySelector("parsererror")?.textContent ?? null,
          sitemapError:
            sitemap.querySelector("parsererror")?.textContent ?? null,
          sitemapUrl: sitemap.querySelector("loc")?.textContent ?? "",
          title: rss.querySelector("channel > title")?.textContent ?? "",
          description:
            rss.querySelector("channel > description")?.textContent ?? "",
          link: rss.querySelector("channel > link")?.textContent ?? "",
          items: Array.from(rss.querySelectorAll("channel > item"), (item) => ({
            link: item.querySelector("link")?.textContent ?? "",
            guid: item.querySelector("guid")?.textContent ?? "",
          })),
        };
      },
      {
        rssXml: await rssResponse.text(),
        sitemapXml: await sitemapResponse.text(),
      },
    );

    expect(feed.rssError).toBeNull();
    expect(feed.sitemapError).toBeNull();
    expect(feed.title.trim()).not.toBe("");
    expect(feed.description.trim()).not.toBe("");
    expect(feed.title).toBe(SITE_NAME);
    expect(feed.description).toBe(SITE_BLURB);

    const siteOrigin = new URL(feed.sitemapUrl).origin;
    expect(feed.link).toBe(`${siteOrigin}/`);
    expect(feed.items.length).toBeGreaterThan(0);
    for (const item of feed.items) {
      expect(new URL(item.link).origin).toBe(siteOrigin);
      expect(new URL(item.guid).origin).toBe(siteOrigin);
      expect(item.guid).toBe(item.link);
    }
    expect(
      feed.items.map((item) => new URL(item.link).pathname.replace(/\/$/, "")),
    ).toContain("/why-dragon");
  });

  test("/llms.txt lists posts in the expected shape", async ({ request }) => {
    const res = await request.get("/llms.txt");
    expect(res.status()).toBe(200);
    const body = await res.text();

    expect(body).toMatch(/^# .+/m);
    expect(body).toContain("## Posts");
    // At least one known post rendered as `- [Title](absolute-url)`
    expect(body).toMatch(
      /- \[Why Would You Fight a Dragon\?\]\(https?:\/\/[^)]+\/why-dragon\)/,
    );
  });

  test("/llms-full.txt concatenates raw post bodies without frontmatter", async ({
    request,
  }) => {
    const res = await request.get("/llms-full.txt");
    expect(res.status()).toBe(200);
    const body = await res.text();

    expect(body).toContain("# Why Would You Fight a Dragon?");
    expect(body).toContain("---"); // separator between posts
    // Frontmatter fences should be stripped — the file starts with `---\ndate:`,
    // so a leading `tags:` line would prove we leaked frontmatter.
    expect(body).not.toMatch(/^tags:\s*\[/m);
  });

  test("/<post>.md returns raw markdown body with the title heading", async ({
    request,
  }) => {
    const res = await request.get("/why-dragon.md");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body.startsWith("# Why Would You Fight a Dragon?")).toBe(true);
    expect(body).not.toMatch(/^---\n/);
  });
});

test.describe("head metadata for agents", () => {
  test("post page has canonical, markdown alt, and JSON-LD", async ({
    page,
  }) => {
    await page.goto("/why-dragon/");

    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveAttribute(
      "href",
      /https?:\/\/.+\/why-dragon\/?$/,
    );

    const mdAlt = page.locator('link[rel="alternate"][type="text/markdown"]');
    await expect(mdAlt).toHaveAttribute(
      "href",
      /https?:\/\/.+\/why-dragon\.md$/,
    );

    const jsonLdBlocks = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    const parsed = jsonLdBlocks.map(
      (t) => JSON.parse(t) as Record<string, unknown>,
    );
    const types = parsed.map((p) => p["@type"]);
    expect(types).toContain("WebSite");
    expect(types).toContain("BlogPosting");

    const post = parsed.find((p) => p["@type"] === "BlogPosting")!;
    expect(post["headline"]).toBe("Why Would You Fight a Dragon?");
    expect(typeof post["datePublished"]).toBe("string");
    expect(
      (post["mainEntityOfPage"] as Record<string, unknown>)["@id"],
    ).toMatch(/\/why-dragon\/?$/);
  });

  test("homepage has canonical but no markdown alternate", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /https?:\/\/.+\/$/,
    );
    await expect(
      page.locator('link[rel="alternate"][type="text/markdown"]'),
    ).toHaveCount(0);
  });
});
