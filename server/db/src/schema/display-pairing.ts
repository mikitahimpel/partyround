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
    // A TV linked to a host's account follows the rooms that host opens.
    ownerUserId: text("owner_user_id"),
    linkedAt: integer("linked_at", { mode: "number" }),
    // The code a TV shows while it waits for a host to confirm the link on the web.
    linkCode: text("link_code"),
    linkExpiresAt: integer("link_expires_at", { mode: "number" }),
  },
  (table) => [
    // A code is single-use: it only has to be unique among displays still waiting to pair.
    uniqueIndex("display_pairing_open_code")
      .on(table.code)
      .where(sql`${table.status} = 'unpaired'`),
    index("display_pairing_room_code").on(table.roomCode),
    uniqueIndex("display_pairing_link_code")
      .on(table.linkCode)
      .where(sql`${table.linkCode} is not null`),
    index("display_pairing_owner").on(table.ownerUserId),
  ],
);

/** The room each host opened last, for the TVs linked to that host to follow. */
export const hostOpenRoom = sqliteTable("host_open_room", {
  userId: text("user_id").primaryKey(),
  roomCode: text("room_code").notNull(),
  openedAt: integer("opened_at", { mode: "number" }).notNull(),
});
