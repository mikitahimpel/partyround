import type { DatabaseError } from "../../core";
import { Context, Effect, Layer } from "effect";
import { Database } from "@partyround/db";
import { eq, and, isNull } from "drizzle-orm";
import { role } from "@partyround/db/schema/role";
import type { Role } from "@partyround/schema";

const mapRow = (row: typeof role.$inferSelect): Role => ({
  createdBy: row.createdBy,
  createdTo: row.createdTo,
  name: row.name,
  position: row.position,
  round: row.round,
  isGuessed: Boolean(row.isGuessed),
});

export class RoleRepository extends Context.Service<
  RoleRepository,
  {
    readonly create: (args: {
      createdBy: string;
      createdTo: string;
      round: number;
      position: number;
    }) => Effect.Effect<Role, DatabaseError>;
    readonly getAllByRound: (round: number) => Effect.Effect<ReadonlyArray<Role>, DatabaseError>;
    readonly getUnguessedByRound: (
      round: number,
    ) => Effect.Effect<ReadonlyArray<Role>, DatabaseError>;
    readonly getByUserAndRound: (
      userId: string,
      round: number,
    ) => Effect.Effect<Role | undefined, DatabaseError>;
    readonly updateName: (
      userId: string,
      name: string,
    ) => Effect.Effect<Role | undefined, DatabaseError>;
    readonly markAsGuessed: (userId: string, round: number) => Effect.Effect<Role, DatabaseError>;
  }
>()("RoleRepository") {}

export const RoleRepositoryLive = Layer.effect(
  RoleRepository,
  Effect.gen(function* () {
    const database = yield* Database;

    return {
      create: ({ createdBy, createdTo, round, position }) =>
        database.use(async (db) => {
          const [row] = await db
            .insert(role)
            .values({ createdBy, createdTo, round, position })
            .returning();
          return mapRow(row);
        }),

      getAllByRound: (round) =>
        database.use(async (db) => {
          const rows = await db.select().from(role).where(eq(role.round, round));
          return rows.map(mapRow);
        }),

      getUnguessedByRound: (round) =>
        database.use(async (db) => {
          const rows = await db
            .select()
            .from(role)
            .where(and(eq(role.round, round), eq(role.isGuessed, false)));
          return rows.map(mapRole).sort((a, b) => a.position - b.position);

          function mapRole(r: typeof role.$inferSelect): Role {
            return mapRow(r);
          }
        }),

      getByUserAndRound: (userId, round) =>
        database.use(async (db) => {
          const rows = await db
            .select()
            .from(role)
            .where(and(eq(role.createdTo, userId), eq(role.round, round)));
          return rows.length > 0 ? mapRow(rows[0]) : undefined;
        }),

      updateName: (userId, name) =>
        database.use(async (db) => {
          const rows = await db
            .update(role)
            .set({ name })
            .where(and(eq(role.createdBy, userId), isNull(role.name)))
            .returning();
          return rows.length > 0 ? mapRow(rows[0]) : undefined;
        }),

      markAsGuessed: (userId, round) =>
        database.use(async (db) => {
          const [row] = await db
            .update(role)
            .set({ isGuessed: true })
            .where(and(eq(role.createdTo, userId), eq(role.round, round)))
            .returning();
          return mapRow(row);
        }),
    };
  }),
);
