# Inline comments

[Download the interactive wireframe](./inline-comments.html) and open it in a
browser. It uses a short excerpt from “Why Would You Fight a Dragon?” and a
sample conversation. Comments and replies added during review reset on reload.

## Design

- Keep the discussion in the post's reading column. A single indent and rule
  connect replies to the root comment.
- Give replies to replies a link to the comment they answer. Keep the indent
  fixed on small screens.
- Keep each date and Reply action together at the right edge of the byline.
  Place the fold control at the top of the reply rail. Show a circled chevron
  when the thread is open and the reply count when it is folded.
- Set comment copy, names, and the section heading in the same typeface and
  size. Use one smaller size for metadata and controls. Keep the byline close to
  the comment text.
- Open the composer next to the comment it answers. The Zaduma variant uses one
  size across the discussion and composer, with whitespace between threads and a
  text action below the discussion to start a new comment.
- Use a native textarea with a separate syntax-highlighting layer, as in
  [Ludamus](https://github.com/zagrajmy/ludamus/blob/85695a7c0b1d4c2d92cfe7593ada1c1145e403b4/src/ludamus/client/src/markdown-editor.ts).
  The wireframe supports bold and italic shortcuts, list continuation, and a
  shared Markdown renderer for comments and replies.

## Rollout proposal

Loudmouth Looter would enable comments by default, with a per-post override.
Zaduma would default to disabled, and only the hosted demo post at
`/features/comments` would opt in. That post is dedicated to showcasing
comments. Disabled posts would stay static and need no database configuration.

Keep the post UI independent of the storage provider. Store Markdown source with
a stable post identifier and an optional parent comment ID. Validate that the
parent belongs to the same post and render Markdown with a restricted set of
elements and link protocols. Model pending, visible, and hidden comments. Public
reads return visible comments, and the owner can approve or hide comments once
the moderation flow is available.

| Hosting                                                                                                                                          | Fit                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Vercel Functions](https://vercel.com/docs/functions/usage-and-pricing) + [Neon](https://vercel.com/marketplace/neon)                            | Managed Postgres through the Vercel Marketplace. Vercel migrated its former Postgres product to Neon. Reuse an existing connected Postgres database if one is available.     |
| Vercel Functions + [Turso](https://docs.turso.tech/integrations/vercel)                                                                          | SQLite-compatible SQL over HTTP. The [free plan](https://turso.tech/pricing) includes 5 GB of storage, 500 million row reads per month, and 10 million row writes per month. |
| [Cloudflare Workers](https://developers.cloudflare.com/workers/platform/pricing/) + [D1](https://developers.cloudflare.com/d1/platform/pricing/) | An independent API for sites hosted on other platforms. Worker and database usage can fit within the free tiers for small blogs.                                             |

For either Vercel option, use a same-origin API and brief CDN caching for
visible threads.

## Follow-up · Sign-in and moderation

Land the core comments feature first. The follow-up adds Bluesky sign-in and
owner moderation to Loudmouth Looter. Zaduma can choose its own sign-in
providers.

- **Bluesky** uses AT Protocol OAuth with client metadata hosted on the blog.
  Use the
  [official AT Protocol OAuth client](https://github.com/bluesky-social/atproto/tree/main/packages/oauth/oauth-client-node).
  [OAuth specification](https://atproto.com/specs/oauth)
- Store the stable provider account ID, along with the public handle, display
  name, and avatar. Link the avatar and handle to the profile. A comment can
  link to a specific social post when the commenter supplies its URL.
- Grant owner access on the server using a configured Bluesky DID. New
  submissions enter a pending queue. The owner signs into the site to approve or
  hide comments.

## Wireframe verification

Checked in Chromium at 320, 390, and 1440 px, including light and dark themes.
Verified opening and canceling a composer, preserving a draft, formatting
Markdown, adding comments and replies, folding a thread, and returning focus to
the relevant comment.

## Enable comments

Create a Turso libSQL database and apply `migrations/001-comments.sql` once. Set
`COMMENTS_ENABLED=true`, `COMMENTS_DATABASE_URL`, and
`COMMENTS_DATABASE_AUTH_TOKEN` in the Vercel deployment environment, then
rebuild. Use a separate database for preview deployments. Published posts opt in
by default in Loudmouth Looter. Set `comments: false` on any post to opt out. An
unlisted post can opt in with `comments: true`.

Until the owner interface ships, review `pending` rows in the Turso console. Set
a reviewed row's `status` to `visible` to publish it or `hidden` to hide it. A
hidden comment's replies are hidden with it. Public reads update when the short
CDN cache expires.
