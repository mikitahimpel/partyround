import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * When each connected app (an OAuth client of one user) last called the MCP server. Kept apart
 * from better-auth's own `oauth_*` tables, which the plugin owns and may reshape.
 */
export const oauthClientUsage = sqliteTable(
  "oauth_client_usage",
  {
    userId: text("user_id").notNull(),
    clientId: text("client_id").notNull(),
    lastUsedAt: integer("last_used_at", { mode: "number" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.clientId] })],
);
