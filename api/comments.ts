import { createClient } from "@libsql/client/web";
import { resolve } from "node:path";

import { listCommentablePosts } from "../src/server/comments/allowedPosts";
import { handleComments } from "../src/server/comments/handler";

let configured:
  | { db: ReturnType<typeof createClient>; posts: Set<string> }
  | undefined;

async function comments(request: Request): Promise<Response> {
  const {
    COMMENTS_ENABLED,
    COMMENTS_DATABASE_URL,
    COMMENTS_DATABASE_AUTH_TOKEN,
  } = process.env;
  if (COMMENTS_ENABLED !== "true") return new Response(null, { status: 404 });

  if (!COMMENTS_DATABASE_URL || !COMMENTS_DATABASE_AUTH_TOKEN) {
    return Response.json(
      { message: "Comments are temporarily unavailable." },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  try {
    configured ??= {
      posts: listCommentablePosts(resolve(process.cwd(), "posts")),
      db: createClient({
        url: COMMENTS_DATABASE_URL,
        authToken: COMMENTS_DATABASE_AUTH_TOKEN,
      }),
    };
    return await handleComments(request, configured.db, configured.posts);
  } catch (error) {
    // eslint-disable-next-line no-console -- surface serverless errors in the deployment logs
    console.error("Comments request failed", error);
    return Response.json(
      { message: "Comments are temporarily unavailable." },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}

// eslint-disable-next-line import-x/no-default-export -- Vercel uses the Web Standard default export
export default { fetch: comments };
