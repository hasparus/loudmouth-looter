# Comments and Webmentions

Set `COMMENTS_ENABLED=true` to enable discussions on published, listed posts.
Use `comments: false` in a post’s frontmatter to opt out or `comments: true`
to opt in on an unlisted post. Draft posts are excluded.

## Vercel and Turso

1. Set the canonical production origin in `src/lib/siteMeta.tsx`.
2. Apply `migrations/001-comments.sql` and `migrations/002-webmentions.sql` in
   order on Turso. For an existing comments database, apply only the second.
3. Set `COMMENTS_ENABLED=true`, `COMMENTS_DATABASE_URL`, and
   `COMMENTS_DATABASE_AUTH_TOKEN` in Vercel, then rebuild.

Moderate rows in the Turso console by setting `comments.status` to `visible`
or `hidden`. A withdrawn Webmention also needs a verified backlink before it can
appear again. Approved native comments have permalinks at `/comments/<id>`,
and the Webmention endpoint accepts requests at `/api/webmention`.

## Outgoing Webmentions

Set the Actions repository variable `COMMENTS_ENABLED` to `true` and add
`COMMENTS_DATABASE_URL` and `COMMENTS_DATABASE_AUTH_TOKEN` as Actions secrets
for the production database. The production deployment and the hourly workflow
queue and retry delivery from the public canonical site. Outgoing discovery
includes published, listed articles even when their comments are disabled.

To backfill past articles or retry now, run:

```sh
gh workflow run webmentions.yml --ref main
```
