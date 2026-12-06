import { compile } from "@mdx-js/mdx";
import { expect, test } from "bun:test";

import { markLinkedImagesPlugin } from "./markLinkedImagesPlugin";

test("marks linked Markdown images but leaves standalone images eligible", async () => {
  const output = String(
    await compile(
      "[![Linked](./linked.webp)](/destination)\n\n![Standalone](./standalone.webp)",
      { jsx: true, rehypePlugins: [markLinkedImagesPlugin] },
    ),
  );
  expect(output).toContain(
    '<_components.img src="./linked.webp" alt="Linked" data-linked-image=""',
  );
  expect(output).toContain(
    '<_components.img src="./standalone.webp" alt="Standalone" />',
  );
});

test("also marks Markdown images nested in literal MDX links", async () => {
  const output = String(
    await compile(
      '<a href="/destination">\n\n![Linked](./linked.webp)\n\n</a>',
      { jsx: true, rehypePlugins: [markLinkedImagesPlugin] },
    ),
  );
  expect(output).toContain(
    '<_components.img src="./linked.webp" alt="Linked" data-linked-image=""',
  );
});
