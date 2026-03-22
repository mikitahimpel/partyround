import { Effect, Layer } from "effect"
import { GameService } from "../game-service.js"
import { PlayerService } from "../player-service.js"
import { QuizRepository } from "../quiz-repository.js"
import { WsBroadcast } from "../ws-broadcast.js"
import { GameEngine, GameError, type GameAction, type GameStateChange } from "@party-games/server-core"

const mapGameError = Effect.mapError((e: any) =>
  new GameError({ message: e.message ?? String(e), code: e._tag ?? "UNKNOWN" }),
)

export const QuizEngineLive = Layer.effect(
  GameEngine,
  Effect.gen(function* () {
    const gameService = yield* GameService
    const playerService = yield* PlayerService
    const quizRepository = yield* QuizRepository
    const broadcast = yield* WsBroadcast

    const broadcastSync = (entity: string, action: "insert" | "update", data: unknown) =>
      broadcast.broadcast({ type: "sync", entity, action, data })

    const self = {
      setup: (players: ReadonlyArray<any>) =>
        Effect.gen(function* () {
          const currentGame = yield* gameService.get().pipe(mapGameError)
          const activeRound = currentGame.activeRound === null ? 1 : currentGame.activeRound + 1
          const game = yield* gameService.updateActiveRound({ activeRound, status: "planning" }).pipe(mapGameError)
          yield* broadcastSync("game", "update", game)
          return { game, events: [] } as GameStateChange
        }),

      handleAction: (action: GameAction) =>
        Effect.gen(function* () {
          switch (action.action) {
            case "add-question": {
              const { question, options, correctOptionIndex, timeLimit } = action.payload as {
                question: string; options: string[]; correctOptionIndex: number; timeLimit?: number
              }
              const game = yield* gameService.getStarted().pipe(mapGameError)
              const id = crypto.randomUUID()
              const row = yield* quizRepository.createQuestion({
                id, question, options, correctOptionIndex,
                round: game.activeRound, timeLimit: timeLimit ?? null,
              }).pipe(mapGameError)
              yield* broadcastSync("question", "insert", row)
              return { game, events: [{ entity: "question", action: "insert" as const, data: row }] } as GameStateChange
            }

            case "start-quiz": {
              const game = yield* gameService.updateStatus("playing").pipe(mapGameError)
              yield* gameService.updateActiveRolePosition(0).pipe(mapGameError)
              yield* broadcastSync("game", "update", game)
              return { game, events: [] } as GameStateChange
            }

            case "submit-answer": {
              const { questionId, selectedOptionIndex } = action.payload as {
                questionId: string; selectedOptionIndex: number
              }
              const row = yield* quizRepository.createAnswer({
                questionId, userId: action.userId, selectedOptionIndex, answeredAt: Date.now(),
              }).pipe(mapGameError)
              yield* broadcastSync("answer", "insert", row)

              const players = yield* playerService.getAll().pipe(mapGameError)
              const activePlayers = players.filter((p) => p.status !== "disconnected")
              const answers = yield* quizRepository.getAnswersByQuestion(questionId).pipe(mapGameError)

              if (answers.length >= activePlayers.length) {
                const game = yield* gameService.getStarted().pipe(mapGameError)
                const questions = yield* quizRepository.getQuestionsByRound(game.activeRound).pipe(mapGameError)
                const nextIndex = (game.activeRolePosition ?? 0) + 1
                if (nextIndex >= questions.length) {
                  const endedGame = yield* gameService.updateStatus("round-ended").pipe(mapGameError)
                  yield* broadcastSync("game", "update", endedGame)
                  return { game: endedGame, events: [] } as GameStateChange
                }
                const updatedGame = yield* gameService.updateActiveRolePosition(nextIndex).pipe(mapGameError)
                yield* broadcastSync("game", "update", updatedGame)
                return { game: updatedGame, events: [] } as GameStateChange
              }

              const game = yield* gameService.get().pipe(mapGameError)
              return { game, events: [] } as GameStateChange
            }

            case "ready": {
              const updated = yield* playerService.updateStatus({ userId: action.userId, status: "ready" }).pipe(mapGameError)
              yield* broadcastSync("player", "update", updated)
              const game = yield* gameService.get().pipe(mapGameError)
              return { game, events: [{ entity: "player", action: "update" as const, data: updated }] } as GameStateChange
            }

            case "start": {
              const allPlayers = yield* playerService.getAll().pipe(mapGameError)
              if (allPlayers.length < 2) return yield* Effect.fail(new GameError({ message: "Not enough players", code: "NOT_ENOUGH_PLAYERS" }))
              if (allPlayers.some((p) => p.status !== "ready")) return yield* Effect.fail(new GameError({ message: "Not all ready", code: "PLAYERS_NOT_READY" }))
              const caller = allPlayers.find((p) => p.userId === action.userId)
              if (!caller?.isAdmin) return yield* Effect.fail(new GameError({ message: "Not admin", code: "NOT_ADMIN" }))
              return yield* self.setup(allPlayers)
            }

            case "next-round": {
              const allPlayers = yield* playerService.getAll().pipe(mapGameError)
              return yield* self.setup(allPlayers)
            }

            default:
              return yield* Effect.fail(new GameError({ message: `Unknown action: ${action.action}`, code: "UNKNOWN_ACTION" }))
          }
        }),

      getState: () => gameService.get().pipe(mapGameError),
    }
    return self
  }),
)
