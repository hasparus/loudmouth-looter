import { join, resolve } from "node:path";
import { readdir, readFile } from "node:fs/promises";
import { compile } from "tailwindcss";

const design = import.meta.dir;
const root = resolve(design, "../../..");
const check = process.argv.includes("--check");
const dependency = (name) => join(root, "node_modules", name);

const sharedPackages = [
  "entities",
  "linkify-it",
  "markdown-actions",
  "markdown-it",
  "mdurl",
  "punycode.js",
  "tailwindcss",
  "uc.micro",
  "yace",
];

async function packageLicense(name) {
  const path = dependency(name);
  const filename = (await readdir(path))
    .sort()
    .find((file) => file.startsWith("LICENSE"));
  if (!filename) throw new Error("Missing license for " + name);
  return name + "\n" + (await readFile(join(path, filename), "utf8"));
}

async function compileTheme(path) {
  const source = await readFile(path, "utf8");
  const theme = await compile(
    source.replace(/@theme(?: default)?\s+\{/, "@theme static {"),
  );
  return theme.build([]);
}

async function embedSiteFonts(css) {
  const fonts = [
    ...new Set(
      [...css.matchAll(/url\("(\/?[^"()]+\.woff2)"\)/g)].map(
        (match) => match[1],
      ),
    ),
  ];
  const embedded = await Promise.all(
    fonts.map(async (url) => {
      const file = url.startsWith("/")
        ? join(root, "public", url.slice(1))
        : dependency(url);
      const data = (await readFile(file)).toString("base64");
      return [url, "data:font/woff2;base64," + data];
    }),
  );
  for (const [url, data] of embedded)
    css = css.replaceAll('url("' + url + '")', 'url("' + data + '")');
  return css;
}

const [template, previewCss, reset, loudmouthCss, zadumaCss, bundle, licenses] =
  await Promise.all([
    readFile(join(design, "template.html"), "utf8"),
    readFile(join(design, "preview.css"), "utf8"),
    readFile(dependency("tailwindcss/preflight.css"), "utf8"),
    compileTheme(join(root, "src/global-styles/skin.css")).then(embedSiteFonts),
    compileTheme(dependency("tailwindcss/theme.css")),
    Bun.build({
      entrypoints: [join(design, "preview.js")],
      target: "browser",
      format: "iife",
      minify: true,
    }),
    Promise.all(sharedPackages.map(packageLicense)),
  ]);

const [script] = bundle.outputs;
if (!bundle.success || !script)
  throw new Error("Could not bundle the comments preview");
const javascript = (await script.text()).replace(/<\/script/gi, "<\\/script");
const button =
  '<button type="button" class="write-action zaduma-hover-before" data-action="add" aria-expanded="false">Leave a comment</button>';
const composer = '<div id="new-comment"></div>';

const inter = (
  await readFile(join(design, "inter-latin-variable.woff2"))
).toString("base64");
const interCss = `@font-face {
  font-family: "Inter";
  src: url("data:font/woff2;base64,${inter}") format("woff2");
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
}`;

const skins = [
  {
    key: "loudmouth",
    name: "Loudmouth Looter",
    url: "https://lol.haspar.us/",
    postPath: "why-dragon/",
    filename: "inline-comments.html",
    style: loudmouthCss,
    licenseFiles: await Promise.all([
      readFile(join(root, "public/fonts/Avara-OFL.txt"), "utf8"),
      packageLicense("@fontsource/crimson-text"),
      packageLicense("@fontsource/caveat"),
    ]),
    header:
      '<header><time datetime="2026-06-06" class="post-date all-small-caps">sabbatum ante f. S. Barnabae MMXXVI</time><h1 id="sample-post">Why Would You Fight a Dragon?</h1></header>',
    excerpt:
      '<p>That’s basically the game. Well, at least a part of it. Go grab a PDF <a href="https://hasparus.itch.io/">on itch.io</a>.</p>',
    rule: '<div role="separator" class="post-rule"><span aria-hidden="true">❦</span></div>',
    composerAfterThreads: false,
  },
  {
    key: "zaduma",
    name: "Zaduma",
    url: "https://zaduma.haspar.us/",
    postPath: "features/comments/",
    filename: "zaduma-inline-comments.html",
    style: zadumaCss + interCss,
    licenseFiles: [await readFile(join(design, "Inter-OFL.txt"), "utf8")],
    header: '<header><h1 id="sample-post">Comments demo</h1></header>',
    excerpt:
      "<p>Comments are enabled on this post only. Start a thread or reply below. You can format your comment with Markdown.</p>",
    rule: "",
    composerAfterThreads: true,
  },
];

for (const skin of skins) {
  const sample = JSON.parse(
    await readFile(join(design, skin.key + ".json"), "utf8"),
  );
  const atEnd = skin.composerAfterThreads;
  const licenseText = [...skin.licenseFiles, ...licenses]
    .join("\n\n")
    .replaceAll("--", "—");
  const replacements = {
    SKIN: skin.key,
    SITE_NAME: skin.name,
    SITE_URL: skin.url,
    POST_URL: new URL(skin.postPath, skin.url).href,
    POST_HEADER: skin.header,
    POST_EXCERPT: skin.excerpt,
    POST_RULE: skin.rule,
    WRITE_TOP: atEnd ? "" : button,
    COMPOSER_TOP: atEnd ? "" : composer,
    WRITE_BOTTOM: atEnd ? button : "",
    COMPOSER_BOTTOM: atEnd ? composer : "",
    SAMPLE_THREAD: JSON.stringify(sample).replaceAll("<", "\\u003c"),
    SITE_STYLES: `<!-- Embedded font and library licenses\n${licenseText}\n-->\n<style>\n${reset}\n${skin.style}\n</style>`,
    PREVIEW_STYLES: `<style>\n${previewCss}</style>`,
    PREVIEW_SCRIPT: `<script>\n${javascript}\n</script>`,
  };
  const rendered = template.replace(/<!-- ([A-Z_]+) -->/g, (_, key) => {
    if (!Object.hasOwn(replacements, key))
      throw new Error("Unknown preview placeholder " + key);
    return replacements[key];
  });
  const html = (
    "<!-- Generated by bun run design:comments. Edit docs/design/comments/. -->\n" +
    rendered
  )
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n");
  const output = join(design, "..", skin.filename);
  if (!check) await Bun.write(output, html);
  else if ((await readFile(output, "utf8")) !== html)
    throw new Error(skin.filename + " is stale. Run bun run design:comments.");
}
