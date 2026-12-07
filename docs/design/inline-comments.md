# Inline comments

[Download the interactive wireframe](./inline-comments.html) and open it in a browser. It uses a short excerpt from “Why Would You Fight a Dragon?” and a sample conversation. Comments and replies added during review reset on reload.

## Design

- Keep the discussion in the post's reading column. A single indent and rule connect replies to the root comment.
- Give replies to replies a link to the comment they answer. Keep the indent fixed on small screens.
- Keep each date and Reply action together at the right edge of the byline. Place the fold control at the top of the reply rail. Show a circled chevron when the thread is open and the reply count when it is folded.
- Set comment copy, names, and the section heading in the same typeface and size. Use one smaller size for metadata and controls. Keep the byline close to the comment text.
- Open the composer next to the comment it answers. The Zaduma variant uses whitespace between threads and a text action below the discussion to start a new comment.
- Use a native textarea with a separate syntax-highlighting layer, as in [Ludamus](https://github.com/zagrajmy/ludamus/blob/85695a7c0b1d4c2d92cfe7593ada1c1145e403b4/src/ludamus/client/src/markdown-editor.ts). The wireframe supports bold and italic shortcuts, list continuation, and a shared Markdown renderer for comments and replies.

## Rollout proposal

Loudmouth Looter would enable comments by default, with a per-post override. Zaduma would default to disabled and enable comments on the hosted Markdown Cheat Sheet demo post. Disabled posts would stay static and need no database configuration.

Keep the post UI independent of the storage provider. Store Markdown source with a stable post identifier and an optional parent comment ID. Validate that the parent belongs to the same post and render Markdown with a restricted set of elements and link protocols. Settle the posting identity and moderation flow before allowing public writes.

| Hosting | Fit |
| --- | --- |
| [Vercel Functions](https://vercel.com/docs/functions/usage-and-pricing) + [Neon](https://vercel.com/marketplace/neon) | Start here for the existing Vercel deployment. Use a same-origin API and brief CDN caching for public thread reads. |
| [Cloudflare Workers](https://developers.cloudflare.com/workers/platform/pricing/) + [D1](https://developers.cloudflare.com/d1/platform/pricing/) | An independent API for sites hosted on other platforms. Worker and database usage can fit within the free tiers for small blogs. |

## Wireframe verification

Checked in Chromium at 320, 390, and 1440 px, including light and dark themes. Verified opening and canceling a composer, preserving a draft, formatting Markdown, adding comments and replies, folding a thread, and returning focus to the relevant comment.
