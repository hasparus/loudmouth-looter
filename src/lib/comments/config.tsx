import type { PostFrontmatter } from "../../types";

export function postAllowsComments(
  post: Pick<PostFrontmatter, "comments" | "draft" | "hidden">,
): boolean {
  return !post.draft && (post.comments ?? !post.hidden);
}

export const commentLimits = {
  name: 60,
  body: 1600,
} as const;

export interface PublicComment {
  id: string;
  parentId: string | null;
  name: string;
  html: string;
  createdAt: string;
}
