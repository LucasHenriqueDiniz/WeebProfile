import { type SQL, sql } from "drizzle-orm"
import type { SQLiteColumn } from "drizzle-orm/sqlite-core"

/** A plugins config is a few thousand characters without drawings and uploaded pictures. */
const WHOLE_UP_TO = 50_000

/**
 * A plugins config as a query over many rows reads it. A row holds up to 2 MB of drawings and
 * pictures and a Worker has 128 MB for all of them, so a long config comes as its outline, made
 * inside D1: each plugin without the options of its sections. One that is long even so, or is
 * not a config, comes empty: anyone writes a public template's row, and it cannot stop the list.
 */
export function listedConfig(column: SQLiteColumn): SQL<Record<string, unknown>> {
  const outline = sql`select json_group_object(plugin.key, json_remove(plugin.value, '$.sectionConfigs', '$.fields', '$.nonEssential')) as text from json_each(${column}) as plugin where plugin.type = 'object'`
  return sql`case
    when length(${column}) <= ${WHOLE_UP_TO} then ${column}
    when json_valid(${column}) then (select case when length(text) <= ${WHOLE_UP_TO} then text else '{}' end from (${outline}))
    else '{}'
  end`.mapWith(column) as SQL<Record<string, unknown>>
}
