import { Effect, Layer } from "effect";
import { GameService } from "../game-service";
import { PlayerService } from "../player-service";
import { QuizRepository } from "../quiz-repository";
import { WsBroadcast } from "../ws-broadcast";
import {
  GameEngine,
  GameError,
  stateChange,
  type GameAction,
  type Player,
  type QuizQuestion,
} from "@partyround/schema";

const mapGameError = Effect.mapError(
  (e: { message?: string; _tag?: string }) =>
    new GameError({ message: e.message ?? String(e), code: e._tag ?? "UNKNOWN" }),
);

export const QuizEngineLive = Layer.effect(
  GameEngine,
  Effect.gen(function* () {
    const gameService = yield* GameService;
    const playerService = yield* PlayerService;
    const quizRepository = yield* QuizRepository;
    const broadcast = yield* WsBroadcast;

    const broadcastSync = (entity: string, action: "insert" | "update", data: unknown) =>
      broadcast.broadcast({ type: "sync", entity, action, data });

    const loadQuestionsForRound = (questions: ReadonlyArray<QuizQuestion>, activeRound: number) =>
      Effect.gen(function* () {
        if (questions.length === 0) {
          return yield* Effect.fail(
            new GameError({ message: "No questions provided", code: "NO_QUESTIONS" }),
          );
        }

        const questionsWithRound = questions.map((q, i) => ({
          ...q,
          round: activeRound,
          position: i,
        }));

        yield* quizRepository.insertQuestions(questionsWithRound).pipe(mapGameError);
        for (const q of questionsWithRound) yield* broadcastSync("question", "insert", q);
        return questionsWithRound;
      });

    const self = {
      setup: (_players: ReadonlyArray<Player>) =>
        Effect.gen(function* () {
          const currentGame = yield* gameService.get().pipe(mapGameError);
          const activeRound = currentGame.activeRound === null ? 1 : currentGame.activeRound + 1;
          const game = yield* gameService
            .updateActiveRound({ activeRound, status: "planning" })
            .pipe(mapGameError);
          yield* broadcastSync("game", "update", game);
          return stateChange(game);
        }),

      handleAction: (action: GameAction) =>
        Effect.gen(function* () {
          switch (action.action) {
            case "create-teams": {
              const { teams } = action.payload as {
                teams: Array<{ id: string; name: string; playerIds: string[] }>;
              };
              yield* quizRepository.createTeams(teams).pipe(mapGameError);
              for (const t of teams) yield* broadcastSync("team", "insert", t);
              const game = yield* gameService.get().pipe(mapGameError);
              return stateChange(
                game,
                teams.map((t) => ({ entity: "team", action: "insert" as const, data: t })),
              );
            }

            case "load-questions": {
              const { questions } = action.payload as { questions: ReadonlyArray<QuizQuestion> };
              const game = yield* gameService.getStarted().pipe(mapGameError);
              const questionsWithRound = yield* loadQuestionsForRound(questions, game.activeRound);
              return stateChange(
                game,
                questionsWithRound.map((q) => ({
                  entity: "question",
                  action: "insert" as const,
                  data: q,
                })),
              );
            }

            case "configure-quiz": {
              const { questions } = action.payload as { questions: ReadonlyArray<QuizQuestion> };
              const game = yield* gameService.getStarted().pipe(mapGameError);
              const questionsWithRound = yield* loadQuestionsForRound(questions, game.activeRound);
              yield* gameService.updateStatus("playing").pipe(mapGameError);
              const updatedGame = yield* gameService.updateActiveRolePosition(0).pipe(mapGameError);
              yield* broadcastSync("game", "update", updatedGame);
              return stateChange(updatedGame, [
                ...questionsWithRound.map((q) => ({
                  entity: "question",
                  action: "insert" as const,
                  data: q,
                })),
                { entity: "game", action: "update" as const, data: updatedGame },
              ]);
            }

            case "start-quiz": {
              yield* gameService.updateStatus("playing").pipe(mapGameError);
              const game = yield* gameService.updateActiveRolePosition(0).pipe(mapGameError);
              yield* broadcastSync("game", "update", game);
              return stateChange(game);
            }

            case "submit-answer": {
              const { questionId, selectedOptionIds, textAnswer } = action.payload as {
                questionId: string;
                selectedOptionIds?: string[];
                textAnswer?: string;
              };
              const game = yield* gameService.getStarted().pipe(mapGameError);
              const questions = yield* quizRepository
                .getQuestionsByRound(game.activeRound)
                .pipe(mapGameError);
              const question = questions.find((q) => q.id === questionId);
              if (!question)
                return yield* Effect.fail(
                  new GameError({ message: "Question not found", code: "QUESTION_NOT_FOUND" }),
                );

              const correctAnswers = question.correctAnswers as string[];
              const submitted =
                selectedOptionIds ?? (textAnswer ? [textAnswer.toLowerCase().trim()] : []);
              const isCorrect =
                question.controlType === "text-input"
                  ? correctAnswers.some((a) => a.toLowerCase().trim() === submitted[0])
                  : submitted.length === correctAnswers.length &&
                    submitted.every((id) => correctAnswers.includes(id));
              const points = isCorrect ? (question.points ?? 10) : 0;

              const answersBeforeSubmit = yield* quizRepository
                .getAnswersByQuestion(questionId)
                .pipe(mapGameError);
              if (answersBeforeSubmit.some((answer) => answer.userId === action.userId)) {
                return yield* Effect.fail(
                  new GameError({
                    message: "Answer already submitted",
                    code: "ANSWER_ALREADY_SUBMITTED",
                  }),
                );
              }

              const row = yield* quizRepository
                .createAnswer({
                  questionId,
                  userId: action.userId,
                  selectedOptionIds: submitted,
                  textAnswer,
                  answeredAt: Date.now(),
                  isCorrect,
                  points,
                })
                .pipe(mapGameError);
              yield* broadcastSync("answer", "insert", row);

              const players = yield* playerService.getAll().pipe(mapGameError);
              const activePlayers = players.filter((p) => p.status !== "disconnected");
              const answers = [...answersBeforeSubmit, row];

              if (answers.length >= activePlayers.length) {
                const nextIndex = (game.activeRolePosition ?? 0) + 1;
                if (nextIndex >= questions.length) {
                  const endedGame = yield* gameService
                    .updateStatus("round-ended")
                    .pipe(mapGameError);

                  const teams = yield* quizRepository.getTeams().pipe(mapGameError);
                  if (teams.length > 0) {
                    const allAnswers: Array<{ userId: string; points: number }> = [];
                    for (const q of questions) {
                      const qAnswers = yield* quizRepository
                        .getAnswersByQuestion(q.id)
                        .pipe(mapGameError);
                      allAnswers.push(
                        ...qAnswers.map((a) => ({ userId: a.userId, points: a.points })),
                      );
                    }
                    const teamScores = teams.map((t) => {
                      const memberIds = t.playerIds as string[];
                      const memberAnswers = allAnswers.filter((a) => memberIds.includes(a.userId));
                      return {
                        teamId: t.id,
                        teamName: t.name,
                        score: memberAnswers.reduce((sum, a) => sum + a.points, 0),
                      };
                    });
                    yield* broadcastSync("teamScores", "update", teamScores);
                  }

                  yield* broadcastSync("game", "update", endedGame);
                  return stateChange(endedGame);
                }
                const updatedGame = yield* gameService
                  .updateActiveRolePosition(nextIndex)
                  .pipe(mapGameError);
                yield* broadcastSync("game", "update", updatedGame);
                return stateChange(updatedGame);
              }
              return stateChange(game);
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
              const allPlayers = yield* playerService.getAll().pipe(mapGameError);
              const activePlayers = allPlayers.filter((p) => p.status !== "disconnected");
              if (activePlayers.length < 2)
                return yield* Effect.fail(
                  new GameError({ message: "Not enough players", code: "NOT_ENOUGH_PLAYERS" }),
                );
              if (activePlayers.some((p) => p.status !== "ready"))
                return yield* Effect.fail(
                  new GameError({ message: "Not all ready", code: "PLAYERS_NOT_READY" }),
                );
              const caller = activePlayers.find((p) => p.userId === action.userId);
              if (!caller?.isAdmin)
                return yield* Effect.fail(
                  new GameError({ message: "Not admin", code: "NOT_ADMIN" }),
                );
              return yield* self.setup(activePlayers);
            }

            case "next-round": {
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
