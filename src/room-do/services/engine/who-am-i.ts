import { Effect, Layer } from "effect"
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite"
import { eq, and, isNull } from "drizzle-orm"
import { role } from "@party-games/db/schema/role"
import { GameService } from "../game-service.js"
import { PlayerService } from "../player-service.js"
import { WsBroadcast } from "../ws-broadcast.js"
import { GameEngine, GameError, type GameAction, type GameStateChange } from "@party-games/server-core"
import type { Role } from "@party-games/schema"

type Pair = { from: string; to: string }

const generateRandomPairs = (userIds: string[]): Pair[] => {
  if (userIds.length < 2) throw new Error("Not enough players")
  const fromList = [...userIds]
  let toList = shuffle([...userIds])
  let attempts = 0
  while (fromList.some((f, i) => f === toList[i])) {
    toList = shuffle([...userIds])
    if (++attempts > 1000) throw new Error("Could not generate pairs")
  }
  return fromList.map((from, i) => ({ from, to: toList[i] }))
}

const shuffle = <T>(arr: T[]): T[] => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

const mapRole = (row: typeof role.$inferSelect): Role => ({
  createdBy: row.createdBy,
  createdTo: row.createdTo,
  name: row.name,
  position: row.position,
  round: row.round,
  isGuessed: Boolean(row.isGuessed),
})

const dbQuery = <A>(fn: () => Promise<A>) =>
  Effect.tryPromise({ try: fn, catch: (e) => new GameError(String(e), "DB_ERROR") })

export const WhoAmIEngineLive = Layer.effect(
  GameEngine,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle
    const gameService = yield* GameService
    const playerService = yield* PlayerService
    const broadcast = yield* WsBroadcast

    const broadcastSync = (entity: string, action: "insert" | "update", data: unknown) =>
      broadcast.broadcast({ type: "sync", entity, action, data })

    const mapGameError = Effect.mapError((e: any) => new GameError(e.message ?? String(e), e._tag ?? "UNKNOWN"))

    const self = {
      setup: (players: ReadonlyArray<any>) =>
        Effect.gen(function* () {
          const currentGame = yield* gameService.get().pipe(mapGameError)
          const activeRound = currentGame.activeRound === null ? 1 : currentGame.activeRound + 1
          const game = yield* gameService.updateActiveRound({ activeRound, status: "planning" }).pipe(mapGameError)

          const pairs = generateRandomPairs(players.map((p) => p.userId))
          const positions = shuffle(Array.from({ length: pairs.length }, (_, i) => i))

          const roles: Role[] = []
          for (let i = 0; i < pairs.length; i++) {
            const rows = yield* dbQuery(() =>
              db.insert(role).values({
                createdBy: pairs[i].from,
                createdTo: pairs[i].to,
                round: activeRound,
                position: positions[i],
              }).returning(),
            )
            roles.push(mapRole(rows[0]))
          }

          yield* broadcastSync("game", "update", game)
          for (const r of roles) yield* broadcastSync("role", "insert", r)

          return { game, events: roles.map((r) => ({ entity: "role", action: "insert" as const, data: r })) }
        }),

      handleAction: (action: GameAction) =>
        Effect.gen(function* () {
          switch (action.action) {
            case "setup-role-name": {
              const { name } = action.payload as { name: string }
              const rows = yield* dbQuery(() =>
                db.update(role).set({ name }).where(and(eq(role.createdBy, action.userId), isNull(role.name))).returning(),
              )
              if (rows.length === 0) return yield* Effect.fail(new GameError("Cannot update role", "CANNOT_UPDATE_ROLE"))
              const updatedRole = mapRole(rows[0])
              yield* broadcastSync("role", "update", updatedRole)

              const allRoles = yield* dbQuery(() => db.select().from(role).where(eq(role.round, updatedRole.round)))
              const allNamed = allRoles.length > 0 && allRoles.every((r) => r.name)

              const game = allNamed
                ? yield* gameService.updateStatus("playing").pipe(mapGameError)
                : yield* gameService.get().pipe(mapGameError)

              if (allNamed) yield* broadcastSync("game", "update", game)
              return { game, events: [{ entity: "role", action: "update" as const, data: updatedRole }] } as GameStateChange
            }

            case "guess-role": {
              const { guess } = action.payload as { guess: string }
              const game = yield* gameService.getStarted().pipe(mapGameError)

              const userRoles = yield* dbQuery(() =>
                db.select().from(role).where(and(eq(role.createdTo, action.userId), eq(role.round, game.activeRound))),
              )
              if (userRoles.length === 0) return yield* Effect.fail(new GameError("Role not found", "ROLE_NOT_FOUND"))
              const userRole = mapRole(userRoles[0])

              if (userRole.position !== game.activeRolePosition) {
                return yield* Effect.fail(new GameError("Not your turn", "ROLE_OUT_OF_TURN"))
              }
              if (userRole.name?.toLowerCase().trim() !== guess.toLowerCase().trim()) {
                return yield* Effect.fail(new GameError("Incorrect guess", "INCORRECT_GUESS"))
              }

              const guessedRows = yield* dbQuery(() =>
                db.update(role).set({ isGuessed: true })
                  .where(and(eq(role.createdTo, action.userId), eq(role.round, game.activeRound))).returning(),
              )
              const guessedRole = mapRole(guessedRows[0])
              yield* broadcastSync("role", "update", guessedRole)

              const unguessed = yield* dbQuery(() =>
                db.select().from(role).where(and(eq(role.round, game.activeRound), eq(role.isGuessed, false))),
              )

              if (unguessed.length === 0) {
                const endedGame = yield* gameService.updateStatus("round-ended").pipe(mapGameError)
                yield* broadcastSync("game", "update", endedGame)
                return { game: endedGame, events: [{ entity: "role", action: "update" as const, data: guessedRole }] } as GameStateChange
              }

              const sorted = [...unguessed].sort((a, b) => a.position - b.position)
              const next = sorted.find((r) => r.position > game.activeRolePosition) ?? sorted[0]
              const updatedGame = yield* gameService.updateActiveRolePosition(next.position).pipe(mapGameError)
              yield* broadcastSync("game", "update", updatedGame)
              return { game: updatedGame, events: [{ entity: "role", action: "update" as const, data: guessedRole }] } as GameStateChange
            }

            case "ready": {
              const players = yield* playerService.updateStatus({ userId: action.userId, status: "ready" }).pipe(mapGameError)
              yield* broadcastSync("player", "update", players)
              const game = yield* gameService.get().pipe(mapGameError)
              return { game, events: [{ entity: "player", action: "update" as const, data: players }] } as GameStateChange
            }

            case "start": {
              const allPlayers = yield* playerService.getAll().pipe(mapGameError)
              if (allPlayers.length < 2) return yield* Effect.fail(new GameError("Not enough players", "NOT_ENOUGH_PLAYERS"))
              if (allPlayers.some((p) => p.status !== "ready")) return yield* Effect.fail(new GameError("Not all ready", "PLAYERS_NOT_READY"))
              const caller = allPlayers.find((p) => p.userId === action.userId)
              if (!caller?.isAdmin) return yield* Effect.fail(new GameError("Not admin", "NOT_ADMIN"))
              return yield* self.setup(allPlayers)
            }

            case "next-round": {
              const allPlayers = yield* playerService.getAll().pipe(mapGameError)
              return yield* self.setup(allPlayers)
            }

            default:
              return yield* Effect.fail(new GameError(`Unknown action: ${action.action}`, "UNKNOWN_ACTION"))
          }
        }),

      getState: () => gameService.get().pipe(mapGameError),
    }
    return self
  }),
)
