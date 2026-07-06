import { Effect, Layer } from "effect";
import { GameService } from "../game-service";
import { PlayerService } from "../player-service";
import { QuizRepository } from "../quiz-repository";
import { WsBroadcast } from "../ws-broadcast";
import { toPublicQuizAnswer, toPublicQuizQuestion } from "../privacy";
import {
  GameEngine,
  GameError,
  stateChange,
  type GameAction,
  type GameStatus,
  type Player,
  type QuizAnswer,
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
    const broadcastAnswerSync = (
      action: "insert" | "update",
      answer: QuizAnswer,
      status?: GameStatus,
    ) =>
      broadcast.broadcastPerUser((viewerUserId) => ({
        type: "sync",
        entity: "answer",
        action,
        data: toPublicQuizAnswer(answer, viewerUserId, status),
      }));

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
        for (const q of questionsWithRound)
          yield* broadcastSync("question", "insert", toPublicQuizQuestion(q));
        return questionsWithRound;
      });

    const self = {
      setup: (_players: ReadonlyArray<Player>) =>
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
              const game = yield* gameService.get().pipe(mapGameError);
              if (game.status !== "planning" || game.activeRound === null) {
                return yield* Effect.fail(
                  new GameError({
                    message: "Cannot create teams outside the planning phase",
                    code: "INVALID_GAME_PHASE",
                  }),
                );
              }

              yield* quizRepository.createTeams(teams).pipe(mapGameError);
              for (const t of teams) yield* broadcastSync("team", "insert", t);
              return stateChange(
                game,
                teams.map((t) => ({ entity: "team", action: "insert" as const, data: t })),
              );
            }

            case "load-questions": {
              const { questions } = action.payload as { questions: ReadonlyArray<QuizQuestion> };
              const game = yield* gameService.get().pipe(mapGameError);
              if (game.status !== "planning" || game.activeRound === null) {
                return yield* Effect.fail(
                  new GameError({
                    message: "Cannot load questions outside the planning phase",
                    code: "INVALID_GAME_PHASE",
                  }),
                );
              }

              const questionsWithRound = yield* loadQuestionsForRound(questions, game.activeRound);
              return stateChange(
                game,
                questionsWithRound.map((q) => ({
                  entity: "question",
                  action: "insert" as const,
                  data: toPublicQuizQuestion(q),
                })),
              );
            }

            case "configure-quiz": {
              const { questions } = action.payload as { questions: ReadonlyArray<QuizQuestion> };
              const game = yield* gameService.get().pipe(mapGameError);
              if (game.status !== "planning" || game.activeRound === null) {
                return yield* Effect.fail(
                  new GameError({
                    message: "Cannot configure quiz outside the planning phase",
                    code: "INVALID_GAME_PHASE",
                  }),
                );
              }

              const questionsWithRound = yield* loadQuestionsForRound(questions, game.activeRound);
              yield* gameService.updateStatus("playing").pipe(mapGameError);
              const updatedGame = yield* gameService.updateActiveRolePosition(0).pipe(mapGameError);
              yield* broadcastSync("game", "update", updatedGame);
              return stateChange(updatedGame, [
                ...questionsWithRound.map((q) => ({
                  entity: "question",
                  action: "insert" as const,
                  data: toPublicQuizQuestion(q),
                })),
                { entity: "game", action: "update" as const, data: updatedGame },
              ]);
            }

            case "start-quiz": {
              const currentGame = yield* gameService.get().pipe(mapGameError);
              if (currentGame.status !== "planning" || currentGame.activeRound === null) {
                return yield* Effect.fail(
                  new GameError({
                    message: "Cannot start quiz outside the planning phase",
                    code: "INVALID_GAME_PHASE",
                  }),
                );
              }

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
              if (game.status !== "playing") {
                return yield* Effect.fail(
                  new GameError({
                    message: "Cannot submit an answer outside the playing phase",
                    code: "INVALID_GAME_PHASE",
                  }),
                );
              }

              const questions = yield* quizRepository
                .getQuestionsByRound(game.activeRound)
                .pipe(mapGameError);
              const question = questions.find((q) => q.id === questionId);
              if (!question)
                return yield* Effect.fail(
                  new GameError({ message: "Question not found", code: "QUESTION_NOT_FOUND" }),
                );

              const currentQuestion = questions.find(
                (q, index) => (q.position ?? index) === game.activeRolePosition,
              );
              if (currentQuestion?.id !== questionId) {
                return yield* Effect.fail(
                  new GameError({
                    message: "Question is not currently active",
                    code: "QUESTION_NOT_ACTIVE",
                  }),
                );
              }

              const correctAnswers = question.correctAnswers as string[];
              const submittedTextAnswer =
                question.controlType === "text-input"
                  ? (textAnswer ?? selectedOptionIds?.[0])
                  : textAnswer;
              const normalizedTextAnswer = submittedTextAnswer?.toLowerCase().trim();
              const submitted =
                question.controlType === "text-input"
                  ? normalizedTextAnswer
                    ? [normalizedTextAnswer]
                    : []
                  : (selectedOptionIds ?? []);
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
                  textAnswer: submittedTextAnswer,
                  answeredAt: Date.now(),
                  isCorrect,
                  points,
                })
                .pipe(mapGameError);
              yield* broadcastAnswerSync("insert", row, game.status);

              const players = yield* playerService.getAll().pipe(mapGameError);
              const activePlayers = players.filter((p) => p.status !== "disconnected");
              const answers = [...answersBeforeSubmit, row];

              if (answers.length >= activePlayers.length) {
                const nextIndex = (game.activeRolePosition ?? 0) + 1;
                if (nextIndex >= questions.length) {
                  const endedGame = yield* gameService
                    .updateStatus("round-ended")
                    .pipe(mapGameError);

                  const allAnswers: QuizAnswer[] = [];
                  for (const q of questions) {
                    const qAnswers = yield* quizRepository
                      .getAnswersByQuestion(q.id)
                      .pipe(mapGameError);
                    allAnswers.push(...qAnswers);
                  }

                  const teams = yield* quizRepository.getTeams().pipe(mapGameError);
                  const teamScores =
                    teams.length > 0
                      ? teams.map((t) => {
                          const memberIds = t.playerIds as string[];
                          const memberAnswers = allAnswers.filter((a) =>
                            memberIds.includes(a.userId),
                          );
                          return {
                            teamId: t.id,
                            teamName: t.name,
                            score: memberAnswers.reduce((sum, a) => sum + a.points, 0),
                          };
                        })
                      : [];

                  yield* broadcastSync("game", "update", endedGame);
                  for (const answer of allAnswers) {
                    yield* broadcastAnswerSync("update", answer, endedGame.status);
                  }
                  if (teams.length > 0) {
                    yield* broadcastSync("teamScores", "update", teamScores);
                  }

                  return stateChange(endedGame, [
                    ...allAnswers.map((answer) => ({
                      entity: "answer",
                      action: "update" as const,
                      data: toPublicQuizAnswer(answer, action.userId, endedGame.status),
                    })),
                    ...(teamScores.length > 0
                      ? [
                          {
                            entity: "teamScores",
                            action: "update" as const,
                            data: teamScores,
                          },
                        ]
                      : []),
                  ]);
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
