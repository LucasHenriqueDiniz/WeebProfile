import { count, inArray, sql } from "drizzle-orm"
import { queryInChunks, type DB } from "./db"
import { templateLikes } from "../../../lib/db/schema"

export interface TemplateLikes {
  likesCount: number
  userLiked: boolean
}

/**
 * How many likes each template has and whether the viewer gave one, counted by the
 * database: the routes used to load every like of every listed template to count them
 * here. A template nobody liked has no entry; read it through `likesOf`.
 */
export async function likesByTemplate(
  db: DB,
  templateIds: string[],
  viewerId: string | null
): Promise<Map<string, TemplateLikes>> {
  const rows = await queryInChunks(
    templateIds,
    (chunk) =>
      db
        .select({
          templateId: templateLikes.templateId,
          likesCount: count(),
          // Compared with NULL for a signed-out viewer, which is never true.
          userLiked: sql<number | null>`max(${templateLikes.userId} = ${viewerId})`,
        })
        .from(templateLikes)
        .where(inArray(templateLikes.templateId, chunk))
        .groupBy(templateLikes.templateId),
    1
  )
  return new Map(
    rows.map(({ templateId, likesCount, userLiked }) => [templateId, { likesCount, userLiked: userLiked === 1 }])
  )
}

export function likesOf(likes: Map<string, TemplateLikes>, templateId: string): TemplateLikes {
  return likes.get(templateId) ?? { likesCount: 0, userLiked: false }
}
