import { DatabaseError } from "../../core";
import { Context, Effect, Layer } from "effect";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";
import { eq, and, isNull } from "drizzle-orm";
import { role } from "@party-games/db/schema/role";
import type { Role } from "@party-games/schema";

const mapRow = (row: typeof role.$inferSelect): Role => ({
  createdBy: row.createdBy,
  createdTo: row.createdTo,
  name: row.name,
  position: row.position,
  round: row.round,
  isGuessed: Boolean(row.isGuessed),
});

export class RoleRepository extends Context.Tag("RoleRepository")<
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
>() {}

export const RoleRepositoryLive = Layer.effect(
  RoleRepository,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle;

    return {
      create: ({ createdBy, createdTo, round, position }) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db
              .insert(role)
              .values({ createdBy, createdTo, round, position })
              .returning();
            return mapRow(row);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      getAllByRound: (round) =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(role).where(eq(role.round, round));
            return rows.map(mapRow);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      getUnguessedByRound: (round) =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db
              .select()
              .from(role)
              .where(and(eq(role.round, round), eq(role.isGuessed, false)));
            return rows.map(mapRole).sort((a, b) => a.position - b.position);

            function mapRole(r: typeof role.$inferSelect): Role {
              return mapRow(r);
            }
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      getByUserAndRound: (userId, round) =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db
              .select()
              .from(role)
              .where(and(eq(role.createdTo, userId), eq(role.round, round)));
            return rows.length > 0 ? mapRow(rows[0]) : undefined;
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      updateName: (userId, name) =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db
              .update(role)
              .set({ name })
              .where(and(eq(role.createdBy, userId), isNull(role.name)))
              .returning();
            return rows.length > 0 ? mapRow(rows[0]) : undefined;
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      markAsGuessed: (userId, round) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db
              .update(role)
              .set({ isGuessed: true })
              .where(and(eq(role.createdTo, userId), eq(role.round, round)))
              .returning();
            return mapRow(row);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),
    };
  }),
);
