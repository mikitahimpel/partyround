import { Context, Effect, Layer } from "effect";
import { Database } from "@partyround/db";
import { eq, and, isNull } from "drizzle-orm";
import { role } from "@partyround/db/schema/role";
import type { Role } from "@partyround/schema";

export type RoleInsert = {
  readonly createdBy: string;
  readonly createdTo: string;
  readonly round: number;
  readonly position: number;
};

const mapRow = (row: typeof role.$inferSelect): Role => ({
  createdBy: row.createdBy,
  createdTo: row.createdTo,
  name: row.name,
  position: row.position,
  round: row.round,
  isGuessed: Boolean(row.isGuessed),
});

const byPosition = (left: Role, right: Role) => left.position - right.position;

export class RoleRepository extends Context.Service<RoleRepository>()("RoleRepository", {
  make: Effect.gen(function* () {
    const database = yield* Database;

    const create = Effect.fn("RoleRepository.create")(function* (values: RoleInsert) {
      return yield* database.use(async (db) => {
        const [row] = await db.insert(role).values(values).returning();
        return mapRow(row);
      });
    });

    const getAllByRound = Effect.fn("RoleRepository.getAllByRound")(function* (round: number) {
      return yield* database.use(async (db) => {
        const rows = await db.select().from(role).where(eq(role.round, round));
        return rows.map(mapRow);
      });
    });

    const getUnguessedByRound = Effect.fn("RoleRepository.getUnguessedByRound")(function* (
      round: number,
    ) {
      return yield* database.use(async (db) => {
        const rows = await db
          .select()
          .from(role)
          .where(and(eq(role.round, round), eq(role.isGuessed, false)));
        return rows.map(mapRow).sort(byPosition);
      });
    });

    const getByUserAndRound = Effect.fn("RoleRepository.getByUserAndRound")(function* (
      userId: string,
      round: number,
    ) {
      return yield* database.use(async (db) => {
        const rows = await db
          .select()
          .from(role)
          .where(and(eq(role.createdTo, userId), eq(role.round, round)));
        return rows.length > 0 ? mapRow(rows[0]) : undefined;
      });
    });

    const updateName = Effect.fn("RoleRepository.updateName")(function* (
      userId: string,
      name: string,
    ) {
      return yield* database.use(async (db) => {
        const rows = await db
          .update(role)
          .set({ name })
          .where(and(eq(role.createdBy, userId), isNull(role.name)))
          .returning();
        return rows.length > 0 ? mapRow(rows[0]) : undefined;
      });
    });

    const markAsGuessed = Effect.fn("RoleRepository.markAsGuessed")(function* (
      userId: string,
      round: number,
    ) {
      return yield* database.use(async (db) => {
        const [row] = await db
          .update(role)
          .set({ isGuessed: true })
          .where(and(eq(role.createdTo, userId), eq(role.round, round)))
          .returning();
        return mapRow(row);
      });
    });

    return {
      create,
      getAllByRound,
      getUnguessedByRound,
      getByUserAndRound,
      updateName,
      markAsGuessed,
    };
  }),
}) {
  static readonly layer = Layer.effect(RoleRepository, RoleRepository.make);
}
