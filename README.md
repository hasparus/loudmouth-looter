# loudmouth-looter

Personal site with a rich-text MDX editor, live at [lol.haspar.us]. Scaffolded
from [zaduma], an Astro starter for understated personal websites.

[lol.haspar.us]: https://lol.haspar.us
[zaduma]: https://github.com/hasparus/zaduma

## Quick start

```sh
bun install
cp .env.example .env.local   # fill in OG_IMAGE_SECRET (placeholder is fine locally)
bun run dev                  # → http://localhost:4321
# open http://localhost:4321/editor to try the MDX editor
```

## The editor

`/editor` is a contenteditable React island backed by the File System Access
API. Open a `.mdx` post, edit, save. Nothing hits a server.

- **Slash menu**: type `/squares 4` (or `/circles`, `/rhombs`) to insert a Track
  atom; `/arrow` and `/chevron` insert marker lines. Move cards are authored as
  `<Move>` blocks in MDX.
- **GFM tasks**: type `- [ ] ` to start an interactive task list.
- **Track props**: `value` (static fill), `defaultValue` (interactive,
  ephemeral), `max` (1–12). `value` beats `defaultValue`.
- Atoms render identically in the editor and on published pages via the shared
  stylesheet `src/editor/editor-atoms.css`.

## Commands

| Command             | Action                                                                               |
| :------------------ | :----------------------------------------------------------------------------------- |
| `bun run dev`       | Dev server at `localhost:4321`                                                       |
| `bun run build`     | Production build to `./dist/` (needs `OG_IMAGE_SECRET`)                              |
| `bun run preview`   | Preview the production build locally                                                 |
| `bun run lint`      | ESLint (zero warnings allowed)                                                       |
| `bun run typecheck` | `astro check` + two `tsc` passes (Solid + React)                                     |
| `bun run format`    | Prettier write                                                                       |
| `bun run ci`        | lint + prettier check (local pre-push gate; CI runs lint/typecheck/tests separately) |
| `bun run test:unit` | Unit tests with `tsconfig.test.json`                                                 |
| `bun run test`      | Playwright e2e (requires `bun run build` first)                                      |

Use `bun run test:unit` rather than bare `bun test`. The unit tests use Solid’s
hyperscript JSX runtime; Astro still uses the Solid compiler for the site.

## Project structure

```
posts/              MDX blog posts
public/             static assets
src/
  build-time/       remark/rehype plugins
  editor/           React 19 rich-text editor (File System Access API)
  global-styles/    fonts, body, prose
  layouts/          BaseLayout.astro, PostLayout.astro
  lib/              shared utils and UI components (SolidJS)
  pages/            Astro routes
api/                Vercel serverless functions
e2e/                Playwright visual-regression + e2e tests
```

## Deploying

CI (`/.github/workflows/ci.yml`) runs lint → typecheck → unit tests → build →
e2e → Vercel deploy → Lighthouse.

Secrets required in GitHub Actions:

| Secret              | Purpose                              |
| :------------------ | :----------------------------------- |
| `OG_IMAGE_SECRET`   | Signs OG image URLs                  |
| `VERCEL_TOKEN`      | Deploy gate (`HAS_VERCEL` condition) |
| `VERCEL_ORG_ID`     | Vercel org                           |
| `VERCEL_PROJECT_ID` | Vercel project                       |

Set both `COMMENTS_DATABASE_URL` and `COMMENTS_DATABASE_AUTH_TOKEN` in Vercel
Production to enable comments. Use the URL Turso gives you: `turso://` for
Turso Database or `libsql://` for libSQL. The deployment workflow applies
pending [migrations](./migrations/) before publishing the build.

Set the same two values as GitHub Actions secrets. Production migrations
need the token because Vercel redacts sensitive values on pull. Outbound
Webmentions use both secrets.

## Preview smoke test

Configure a disposable Turso database for the PR branch in Vercel Preview. With
its credentials in your local process environment, run
`node .github/scripts/migrate-comments.mjs` to initialize it.

With the Vercel CLI signed in and Playwright Chromium installed, pass the unique
Preview URL to `node .github/scripts/smoke-comments.mjs "$PREVIEW_URL"`. Supply
the migrated disposable Turso database's `COMMENTS_DATABASE_URL` and
`COMMENTS_DATABASE_AUTH_TOKEN` through the process environment. The smoke test
checks the deployment and database before posting, then verifies persistence
after reload and removes its test rows.
