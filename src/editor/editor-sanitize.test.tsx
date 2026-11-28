import { describe, expect, test } from "bun:test";

import { htmlToMdx, mdxToHtml } from "./editor-mdx";
import { sanitizeHtml, sanitizeUrl } from "./editor-sanitize";

describe("sanitizeUrl", () => {
  test.each([
    `java${"script:"}alert(1)`,
    "java\tscript:alert(1)",
    "java\nscript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "https://example.com/\u0000bad",
  ])("rejects unsafe clipboard URL %s", (url) => {
    expect(sanitizeUrl(url)).toBe("");
  });

  test.each([
    "https://example.com/page",
    "http://example.com",
    "mailto:user@example.com",
    "/relative/path",
    "#heading",
  ])("preserves safe link %s", (url) => {
    expect(sanitizeUrl(url)).toBe(url);
  });
});

describe("sanitizeHtml", () => {
  test("keeps prose blocks and marks, renaming browser tags", () => {
    expect(
      sanitizeHtml(
        "<blockquote><p><del>a</del> <strike>b</strike> <code>c</code></p></blockquote><hr>",
      ),
    ).toBe(
      "<blockquote><p><s>a</s> <s>b</s> <code>c</code></p></blockquote><hr>",
    );
  });

  test("flattens highlighted code blocks to text and keeps the language", () => {
    expect(
      sanitizeHtml(
        '<pre class="shiki"><code class="language-ts"><span style="color:red">const</span> a<br>= 1</code></pre>',
      ),
    ).toBe('<pre data-lang="ts">const a\n= 1</pre>');
  });

  test("keeps the lines of line-per-element code", () => {
    expect(sanitizeHtml("<pre><div>first</div><div>second</div></pre>")).toBe(
      "<pre>first\nsecond\n</pre>",
    );
  });

  test("keeps a numbered list's start number, and only a valid one", () => {
    expect(sanitizeHtml('<ol start="3"><li>c</li></ol>')).toBe(
      '<ol start="3"><li>c</li></ol>',
    );
    expect(sanitizeHtml('<ol start="0"><li>z</li></ol>')).toBe(
      '<ol start="0"><li>z</li></ol>',
    );
    for (const start of ["1", "-2", "x", "1e3", "1234567890"]) {
      expect(sanitizeHtml(`<ol start="${start}"><li>a</li></ol>`)).toBe(
        "<ol><li>a</li></ol>",
      );
    }
    expect(sanitizeHtml('<ul start="3"><li>a</li></ul>')).toBe(
      "<ul><li>a</li></ul>",
    );
  });

  test("drops an unsafe language label", () => {
    expect(sanitizeHtml('<pre data-lang="a&quot; onload=x">y</pre>')).toBe(
      "<pre>y</pre>",
    );
  });
});

describe("Move cards", () => {
  test("a titled card survives a reload", () => {
    const mdx = "<Move>\n## Title\n\nBody **text**.\n</Move>\n";
    const reloaded = sanitizeHtml(mdxToHtml(mdx));
    expect(reloaded).toContain("te-move group");
    expect(reloaded).toContain("data-move-body");
    expect(reloaded).toContain("data-move-title");
    expect(htmlToMdx(reloaded)).toBe(htmlToMdx(mdxToHtml(mdx)));
  });

  test("reloading is stable", () => {
    const once = sanitizeHtml(
      mdxToHtml("<Move illuminated>\n## Bellow\n\nRoar.\n</Move>\n"),
    );
    expect(sanitizeHtml(once)).toBe(once);
    expect(htmlToMdx(once)).toContain("<Move illuminated>");
    expect(htmlToMdx(once)).toContain("## Bellow");
  });

  test("a titled card nested in an untitled one keeps both bodies", () => {
    const mdx =
      "<Move>\nOuter text.\n\n<Move>\n## Inner\n\nInner text.\n</Move>\n</Move>\n";
    const html = mdxToHtml(mdx);
    for (const loaded of [html, sanitizeHtml(html)]) {
      const saved = htmlToMdx(loaded);
      expect(saved).toContain("Outer text.");
      expect(saved).toContain("## Inner");
      expect(saved).toContain("Inner text.");
    }
  });

  test("an untitled card keeps its body", () => {
    const mdx = "<Move>\nJust a body.\n</Move>\n";
    expect(htmlToMdx(sanitizeHtml(mdxToHtml(mdx)))).toContain("Just a body.");
  });

  test("a hostile checkbox id is dropped", () => {
    const html = mdxToHtml("<Move>\n## T\n\nb\n</Move>\n").replace(
      'id="t"',
      'id="x&quot; onclick=&quot;y"',
    );
    expect(sanitizeHtml(html)).not.toContain("onclick");
  });
});
