import { Effect, Layer } from "effect";
import { GameService } from "../game-service";
import { PlayerService } from "../player-service";
import { RoleRepository } from "../role-repository";
import { WsBroadcast } from "../ws-broadcast";
import { toVisibleRole } from "../privacy";
import {
  GameEngine,
  GameError,
  stateChange,
  type GameAction,
  type GameStatus,
  type Player,
  type Role,
} from "@partyround/schema";

type Pair = { from: string; to: string };

const generateRandomPairs = (userIds: string[]): Pair[] => {
  if (userIds.length < 2) throw new Error("Not enough players");
  const fromList = [...userIds];
  let toList = shuffle([...userIds]);
  let attempts = 0;
  while (fromList.some((f, i) => f === toList[i])) {
    toList = shuffle([...userIds]);
    if (++attempts > 1000) throw new Error("Could not generate pairs");
  }
  return fromList.map((from, i) => ({ from, to: toList[i] }));
};

const shuffle = <T>(arr: T[]): T[] => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const mapGameError = Effect.mapError(
  (e: { message?: string; _tag?: string }) =>
    new GameError({
      message: e.message ?? String(e),
      code: e._tag ?? "UNKNOWN",
    }),
);

export const WhoAmIEngineLive = Layer.effect(
  GameEngine,
  Effect.gen(function* () {
    const gameService = yield* GameService;
    const playerService = yield* PlayerService;
    const roleRepository = yield* RoleRepository;
    const broadcast = yield* WsBroadcast;

    const broadcastSync = (entity: string, action: "insert" | "update", data: unknown) =>
      broadcast.broadcast({ type: "sync", entity, action, data });
    const broadcastRoleSync = (action: "insert" | "update", role: Role, status?: GameStatus) =>
      broadcast.broadcastPerUser((viewerUserId) => ({
        type: "sync",
        entity: "role",
        action,
        data: toVisibleRole(role, viewerUserId, status),
      }));

    const self = {
      setup: (players: ReadonlyArray<Player>) =>
        Effect.gen(function* () {
          const currentGame = yield* gameService.get().pipe(mapGameError);
          if (currentGame.status !== "waiting" && currentGame.status !== "round-ended") {
            return yield* Effect.fail(
              new GameError({
                message: "Cannot set up a round from this phase",
                code: "INVALID_GAME_PHASE",
              }),
            );
          }

          const activeRound = currentGame.activeRound === null ? 1 : currentGame.activeRound + 1;
          const game = yield* gameService
            .updateActiveRound({ activeRound, status: "planning" })
            .pipe(mapGameError);

          const pairs = generateRandomPairs(players.map((p) => p.userId));
          const positions = shuffle(Array.from({ length: pairs.length }, (_, i) => i));

          const roles: Role[] = [];
          for (let i = 0; i < pairs.length; i++) {
            const created = yield* roleRepository
              .create({
                createdBy: pairs[i].from,
                createdTo: pairs[i].to,
                round: activeRound,
                position: positions[i],
              })
              .pipe(mapGameError);
            roles.push(created);
          }

          yield* broadcastSync("game", "update", game);
          for (const r of roles) yield* broadcastRoleSync("insert", r, game.status);

          return {
            game,
            events: roles.map((r) => ({
              entity: "role",
              action: "insert" as const,
              data: toVisibleRole(r, undefined, game.status),
            })),
          };
        }),

      handleAction: (action: GameAction) =>
        Effect.gen(function* () {
          switch (action.action) {
            case "setup-role-name": {
              const { name } = action.payload as { name: string };
              const currentGame = yield* gameService.get().pipe(mapGameError);
              if (currentGame.status !== "planning") {
                return yield* Effect.fail(
                  new GameError({
                    message: "Cannot set up role names outside the planning phase",
                    code: "INVALID_GAME_PHASE",
                  }),
                );
              }

              const updated = yield* roleRepository
                .updateName(action.userId, name)
                .pipe(mapGameError);
              if (!updated)
                return yield* Effect.fail(
                  new GameError({
                    message: "Cannot update role",
                    code: "CANNOT_UPDATE_ROLE",
                  }),
                );

              const allRoles = yield* roleRepository
                .getAllByRound(updated.round)
                .pipe(mapGameError);
              const allNamed = allRoles.length > 0 && allRoles.every((r) => r.name);
              const game = allNamed
                ? yield* gameService.updateStatus("playing").pipe(
                    Effect.flatMap(() =>
                      gameService.updateActiveRolePosition(
                        Math.min(...allRoles.map((r) => r.position)),
                      ),
                    ),
                    mapGameError,
                  )
                : currentGame;
              if (allNamed) yield* broadcastSync("game", "update", game);
              yield* broadcastRoleSync("update", updated, game.status);
              return stateChange(game, [
                {
                  entity: "role",
                  action: "update" as const,
                  data: toVisibleRole(updated, action.userId, game.status),
                },
              ]);
            }

            case "guess-role": {
              const { guess } = action.payload as { guess: string };
              const game = yield* gameService.getStarted().pipe(mapGameError);
              if (game.status !== "playing") {
                return yield* Effect.fail(
                  new GameError({
                    message: "Cannot guess roles outside the playing phase",
                    code: "INVALID_GAME_PHASE",
                  }),
                );
              }

              const userRole = yield* roleRepository
                .getByUserAndRound(action.userId, game.activeRound)
                .pipe(mapGameError);
              if (!userRole)
                return yield* Effect.fail(
                  new GameError({
                    message: "Role not found",
                    code: "ROLE_NOT_FOUND",
                  }),
                );
              if (userRole.position !== game.activeRolePosition) {
                return yield* Effect.fail(
                  new GameError({
                    message: "Not your turn",
                    code: "ROLE_OUT_OF_TURN",
                  }),
                );
              }
              if (userRole.name?.toLowerCase().trim() !== guess.toLowerCase().trim()) {
                return yield* Effect.fail(
                  new GameError({
                    message: "Incorrect guess",
                    code: "INCORRECT_GUESS",
                  }),
                );
              }

              const guessedRole = yield* roleRepository
                .markAsGuessed(action.userId, game.activeRound)
                .pipe(mapGameError);
              yield* broadcastRoleSync("update", guessedRole, game.status);

              const unguessed = yield* roleRepository
                .getUnguessedByRound(game.activeRound)
                .pipe(mapGameError);
              if (unguessed.length === 0) {
                const endedGame = yield* gameService.updateStatus("round-ended").pipe(mapGameError);
                yield* broadcastSync("game", "update", endedGame);
                return stateChange(endedGame, [
                  {
                    entity: "role",
                    action: "update" as const,
                    data: toVisibleRole(guessedRole, action.userId, endedGame.status),
                  },
                ]);
              }

              const next =
                unguessed.find((r) => r.position > game.activeRolePosition) ?? unguessed[0];
              const updatedGame = yield* gameService
                .updateActiveRolePosition(next.position)
                .pipe(mapGameError);
              yield* broadcastSync("game", "update", updatedGame);
              return stateChange(updatedGame, [
                {
                  entity: "role",
                  action: "update" as const,
                  data: toVisibleRole(guessedRole, action.userId, updatedGame.status),
                },
              ]);
            }

            case "ready": {
              const updated = yield* playerService
                .updateStatus({ userId: action.userId, status: "ready" })
                .pipe(mapGameError);
              yield* broadcastSync("player", "update", updated);
              const game = yield* gameService.get().pipe(mapGameError);
              return stateChange(game, [
                { entity: "player", action: "update" as const, data: updated },
              ]);
            }

            case "start": {
              const game = yield* gameService.get().pipe(mapGameError);
              if (game.status !== "waiting") {
                return yield* Effect.fail(
                  new GameError({
                    message: "Cannot start game from this phase",
                    code: "INVALID_GAME_PHASE",
                  }),
                );
              }

              const allPlayers = yield* playerService.getAll().pipe(mapGameError);
              const activePlayers = allPlayers.filter((p) => p.status !== "disconnected");
              if (activePlayers.length < 2)
                return yield* Effect.fail(
                  new GameError({
                    message: "Not enough players",
                    code: "NOT_ENOUGH_PLAYERS",
                  }),
                );
              if (activePlayers.some((p) => p.status !== "ready"))
                return yield* Effect.fail(
                  new GameError({
                    message: "Not all ready",
                    code: "PLAYERS_NOT_READY",
                  }),
                );
              const caller = activePlayers.find((p) => p.userId === action.userId);
              if (!caller?.isAdmin)
                return yield* Effect.fail(
                  new GameError({ message: "Not admin", code: "NOT_ADMIN" }),
                );
              return yield* self.setup(activePlayers);
            }

            case "next-round": {
              const game = yield* gameService.get().pipe(mapGameError);
              if (game.status !== "round-ended") {
                return yield* Effect.fail(
                  new GameError({
                    message: "Cannot start the next round from this phase",
                    code: "INVALID_GAME_PHASE",
                  }),
                );
              }

              const allPlayers = yield* playerService.getAll().pipe(mapGameError);
              const activePlayers = allPlayers.filter((p) => p.status !== "disconnected");
              return yield* self.setup(activePlayers);
            }

            default:
              return yield* Effect.fail(
                new GameError({
                  message: `Unknown action: ${action.action}`,
                  code: "UNKNOWN_ACTION",
                }),
              );
          }
        }),

      getState: () => gameService.get().pipe(mapGameError),
    };
    return self;
  }),
);
