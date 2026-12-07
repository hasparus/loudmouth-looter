import type { Client } from "@libsql/client";

import type { PublicComment } from "../../lib/comments/config";
import { commentMarkdown } from "../../lib/comments/markdown";

export interface CommentSubmission {
  id: string;
  parentId: string | null;
  name: string;
  body: string;
}

export async function listVisibleComments(
  db: Client,
  postPath: string,
): Promise<PublicComment[]> {
  // Keep a reply private whenever one of its ancestors is hidden.
  const result = await db.execute({
    sql: `WITH RECURSIVE visible AS (
      SELECT id, parent_id, name, body, created_at
      FROM comments WHERE post_path = :post AND parent_id IS NULL AND status = 'visible'
      UNION ALL
      SELECT comment.id, comment.parent_id, comment.name, comment.body, comment.created_at
      FROM comments AS comment JOIN visible ON comment.parent_id = visible.id
      WHERE comment.post_path = :post AND comment.status = 'visible'
    )
    SELECT * FROM visible ORDER BY created_at, id`,
    args: { post: postPath },
  });

  return result.rows.map((row) => {
    const { id, parent_id: parentId, name, body, created_at: createdAt } = row;
    if (
      typeof id !== "string" ||
      (parentId !== null && typeof parentId !== "string") ||
      typeof name !== "string" ||
      typeof body !== "string" ||
      typeof createdAt !== "string"
    ) {
      throw new Error("Invalid comment row");
    }
    return {
      id,
      parentId,
      name,
      html: commentMarkdown.render(body),
      createdAt,
    };
  });
}

export async function submitComment(
  db: Client,
  postPath: string,
  draft: CommentSubmission,
): Promise<"pending" | "missing-parent" | "queue-full" | "conflict"> {
  const args = {
    post: postPath,
    id: draft.id,
    parent: draft.parentId,
    name: draft.name,
    body: draft.body,
  };
  // Check reply visibility and the pending limit in the same statement as the insert.
  const result = await db.execute({
    sql: `WITH RECURSIVE ancestors AS (
      SELECT id, parent_id, status FROM comments WHERE post_path = :post AND id = :parent
      UNION ALL
      SELECT comment.id, comment.parent_id, comment.status
      FROM comments AS comment JOIN ancestors ON comment.id = ancestors.parent_id
      WHERE comment.post_path = :post
    )
    INSERT INTO comments (id, post_path, parent_id, name, body)
    SELECT :id, :post, :parent, :name, :body
    WHERE (:parent IS NULL OR (
      EXISTS (SELECT 1 FROM ancestors) AND
      NOT EXISTS (SELECT 1 FROM ancestors WHERE status != 'visible')
    ))
    AND (SELECT count(*) FROM comments WHERE post_path = :post AND status = 'pending') < 100
    ON CONFLICT(id) DO NOTHING`,
    args,
  });

  if (result.rowsAffected === 1) return "pending";

  const duplicates = await db.execute({
    sql: "SELECT post_path, parent_id, name, body FROM comments WHERE id = ?",
    args: [draft.id],
  });
  const existing = duplicates.rows[0];
  if (existing) {
    return existing.post_path === postPath &&
      existing.parent_id === draft.parentId &&
      existing.name === draft.name &&
      existing.body === draft.body
      ? "pending"
      : "conflict";
  }

  const queue = await db.execute({
    sql: "SELECT count(*) AS pending FROM comments WHERE post_path = ? AND status = 'pending'",
    args: [postPath],
  });
  return Number(queue.rows[0]?.pending) >= 100
    ? "queue-full"
    : "missing-parent";
}
