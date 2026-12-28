import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const displayPairing = sqliteTable(
  "display_pairing",
  {
    id: text("id").primaryKey(),
    tokenHash: text("token_hash").notNull(),
    code: text("code").notNull(),
    status: text("status", { enum: ["unpaired", "paired", "expired", "revoked"] }).notNull(),
    roomCode: text("room_code"),
    expiresAt: integer("expires_at", { mode: "number" }).notNull(),
    pairedAt: integer("paired_at", { mode: "number" }),
    createdAt: integer("created_at", { mode: "number" }).notNull(),
  },
  (table) => [
    // A code is single-use: it only has to be unique among displays still waiting to pair.
    uniqueIndex("display_pairing_open_code")
      .on(table.code)
      .where(sql`${table.status} = 'unpaired'`),
    index("display_pairing_room_code").on(table.roomCode),
  ],
);
