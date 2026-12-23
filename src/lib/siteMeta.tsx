/**
 * Override these per-site. Consumed by BaseLayout (JSON-LD WebSite),
 * RSS, llms.txt, and llms-full.txt. Consumers may extend this module with
 * an AUTHOR and thread it through PostLayout / rss.
 */
export const SITE_NAME = "loudmouth looter";
export const SITE_BLURB = "rants, mechanics and kitbashes";
/** Emitted as `twitter:site`. X player cards (from `og.video`) need it; without it, posts fall back to `summary_large_image`. */
export const X_HANDLE: string | undefined = undefined;

/**
 * Fallback og:image for pages that don't bring their own (home, tags, 404).
 * Posts override it — see `socialCardOf`. Carries no lettering on
 * purpose: og:title and og:description supply the words, so the art doesn't
 * go stale when a page is retitled. Lives in `public/`, so the path is the
 * filename — swap both together.
 */
export const SITE_OG_IMAGE = "/og-default.webp";

/** Public canonical origin used by the static build and Webmention endpoints. */
export const SITE_URL = "https://lol.haspar.us/";
