import { compile } from "@mdx-js/mdx";
import { expect, test } from "bun:test";

import { unwrapFigcaptionPlugin } from "./unwrapFigcaptionPlugin";

async function compileCaption(source: string) {
  return String(
    await compile(source, {
      jsx: true,
      rehypePlugins: [unwrapFigcaptionPlugin],
    }),
  );
}

test("unwraps a single Markdown paragraph without losing inline formatting", async () => {
  const result = await compileCaption(`
<figure>
  <figcaption className="caption">
    A _caption_ with a [link](https://example.com).
  </figcaption>
</figure>
`);
  expect(result).toContain(
    '<figcaption className="caption">{"A "}<_components.em>',
  );
  expect(result).toContain('<_components.a href="https://example.com">');
  expect(result).not.toContain("<_components.p>");
});

test("keeps multi-block captions and paragraphs outside captions", async () => {
  const result = await compileCaption(`
<figcaption>

First paragraph.

Second paragraph.

</figcaption>

Outside paragraph.
`);
  expect(result).toContain(
    '<figcaption><_components.p>{"First paragraph."}</_components.p><_components.p>{"Second paragraph."}</_components.p></figcaption>',
  );
  expect(result).toContain(
    '<_components.p>{"Outside paragraph."}</_components.p>',
  );
});

test("unwraps a literal MDX paragraph too", async () => {
  const result = await compileCaption(`
<figcaption>
  <p>One paragraph.</p>
</figcaption>
`);
  expect(result).toContain('<figcaption>{"One paragraph."}</figcaption>');
});
