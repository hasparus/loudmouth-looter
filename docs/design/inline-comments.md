# Comments and Webmentions

Open the [Loudmouth Looter](./inline-comments.html) or
[Zaduma](./zaduma-inline-comments.html) interactive preview in a browser. Both
use sample discussions that reset on reload. The live discussion runs through
`src/lib/comments/PostComments.tsx` and the comments and Webmention APIs.

The editable preview sources live in [`comments/`](./comments/). With the
repository’s Bun version and dependencies installed, run
`bun run design:comments` to rebuild both standalone HTML files.
`bun run design:comments --check` checks that the committed HTML matches the
sources. The previews share Markdown rendering and keyboard shortcuts with the
live discussion. The browser suite also builds and exercises the live discussion
with comments enabled.

## Discussion

Readers can leave a comment inline or link to a post from their own site. Sites
that send Webmentions can notify the blog automatically. Readers can also paste
a public response URL. Both paths share the moderation queue and the existing
discussion. Source links distinguish external replies, mentions, likes, and
reposts. Native replies keep the Markdown composer, fold controls, and per-post
settings. The Zaduma demo should enable the feature only at `/features/comments`
and use 14 px for its discussion and composer.

Native Markdown is stored as source. Each approved native comment has a
server-rendered `/comments/<id>` permalink whose Microformats2 entry identifies
the author, publication date, content, and target. The target of a native reply
is its parent’s permalink, or the parent’s original URL for an external reply.
In-site replies write directly to Turso.

External interactions use the same comments table. A source URL and canonical
local target identify a mention. A verified edit returns the entry to pending
moderation. A source that removes its link or returns 404 or 410 is withdrawn.
Section-specific submissions must link to the requested section. A backlink to
another section of the same article preserves the existing canonical mention.
External excerpts render as escaped text. When the backlink belongs to a
Microformats2 entry, that entry supplies the author and excerpt. Pending
comments and replies under a hidden or withdrawn ancestor are omitted from
reads. Their native permalinks return 404.

## Enable on Vercel

1. Set `SITE_URL` in `src/lib/siteMeta.tsx` to the canonical production origin
   of this installation.
2. On the Turso libSQL database, apply `migrations/001-comments.sql` and
   `migrations/002-webmentions.sql` in that order. On an existing comments
   database, apply only the second migration. Both preserve existing native
   comments and their IDs.
3. Set `COMMENTS_ENABLED=true`, `COMMENTS_DATABASE_URL`, and
   `COMMENTS_DATABASE_AUTH_TOKEN` in the Vercel deployment environment, then
   rebuild. Keep preview credentials separate from production.

The static build works without database credentials. With the feature enabled,
published, listed posts opt in by default. Per-post frontmatter
`comments: false` disables the feature and `comments: true` explicitly allows an
unlisted post. Draft posts are excluded. The starter can change its default in
`postAllowsComments`. It can then opt in solely on the Comments demo.

Until the owner interface ships, review pending rows in the Turso console. Set a
reviewed row’s `status` to `visible` to publish it or `hidden` to hide it. Rows
with `source_available = 0` stay out of public reads until their source links
back again and the entry is reviewed. Bluesky sign-in and the owner moderation
UI remain separate follow-ups.

## Receive Webmentions

Eligible articles and public native permalinks advertise `/api/webmention` using
`rel="webmention"`. The endpoint accepts form-encoded `source` and `target`. It
validates the local target before fetching and returns 200 after verification. A
valid submission enters moderation.

The fetcher uses HTTP(S), standard ports, and public DNS answers. It pins the
validated address to the connection, checks redirects individually, enforces an
eight-second deadline and a 512 KiB response limit, and rejects compressed
responses. The receiver limits verification requests per source host and per
site. These limits and the pending queue bound automated submissions. Unknown
targets, malformed requests, and unverified backlinks are rejected. The
[W3C Webmention specification](https://www.w3.org/TR/webmention/) and
[Microformats2 parser](https://github.com/microformats/microformats-parser)
describe the protocol and source markup.

## Deliver after publication

Set the GitHub Actions repository variable `COMMENTS_ENABLED` to `true`. Add
`COMMENTS_DATABASE_URL` and `COMMENTS_DATABASE_AUTH_TOKEN` as Actions secrets
for the same production database. After a successful Vercel production
deployment, CI runs a delivery pass. The hourly workflow scans for newly
approved comments and retries due deliveries. The runner reads the manifest and
pages from the public canonical site. It runs only in GitHub Actions on `main`.
Outgoing discovery covers published, listed articles even when a post has
comments turned off.

Deliveries are keyed by source and target. The worker discovers each endpoint
again when the source changes, sends form-encoded notifications, and records
acceptance. Removed links and deleted public sources re-notify previous
recipients. Failed sends retry with backoff. Source scans record each attempt
and rotate through previously published sources, including when a fetch fails.
Delivery runs after deployment and does not determine the publication result.

To backfill the already deployed site or run an immediate retry pass:

```sh
gh workflow run webmentions.yml --ref main
```

The same command is safe to repeat. It compares current public content against
delivery state and processes up to 24 due deliveries per pass.
