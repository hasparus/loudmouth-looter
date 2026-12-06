import rss from "@astrojs/rss";
import type { APIRoute } from "astro";

import { isPostVisible } from "../lib/isPostVisible";
import { SITE_BLURB, SITE_NAME } from "../lib/siteMeta";
import type { PostProps } from "../types";

const postImportResult = import.meta.glob<PostProps>("../../posts/**/*.mdx", {
  eager: true,
});
const posts = Object.values(postImportResult).filter((p) =>
  isPostVisible(p.frontmatter, { isProd: import.meta.env.PROD }),
);

export const GET: APIRoute = ({ site }) => {
  if (!site) {
    throw new Error("`site` must be set in astro.config for rss.xml");
  }

  return rss({
    title: SITE_NAME,
    description: SITE_BLURB,
    site,
    items: posts.map(({ frontmatter }) => ({
      title: frontmatter.title,
      link: frontmatter.path,
      pubDate: new Date(frontmatter.date),
    })),
  });
};
