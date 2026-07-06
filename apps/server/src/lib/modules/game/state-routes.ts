import { Effect } from "effect";
import type {
  PublicQuizAnswer,
  PublicQuizQuestion,
  QuizAnswer,
  QuizQuestion,
  QuizTeam,
  Role,
} from "@partyround/schema";
import { GameService } from "./game-service";
import { PlayerService } from "./player-service";
import { RoleRepository } from "./role-repository";
import { QuizRepository } from "./quiz-repository";
import { toPublicQuizAnswer, toPublicQuizQuestion, toVisibleRole } from "./privacy";

export const getInitialStateForUser = (viewerUserId?: string) =>
  Effect.gen(function* () {
    const gameService = yield* GameService;
    const playerService = yield* PlayerService;
    const roleRepo = yield* RoleRepository;
    const quizRepo = yield* QuizRepository;

    const game = yield* gameService.get().pipe(Effect.catchAll(() => Effect.succeed(null)));
    const allPlayers = yield* playerService.getAll();
    const players = allPlayers.filter((p) => p.status !== "disconnected");

    let roles: ReadonlyArray<Role> = [];
    let questions: ReadonlyArray<PublicQuizQuestion> = [];
    let answers: ReadonlyArray<PublicQuizAnswer> = [];
    let teams: ReadonlyArray<QuizTeam> = [];

    if (game && game.activeRound !== null) {
      const storedRoles = yield* roleRepo
        .getAllByRound(game.activeRound)
        .pipe(Effect.catchAll(() => Effect.succeed([] as ReadonlyArray<Role>)));
      roles = storedRoles.map((role) => toVisibleRole(role, viewerUserId, game.status));
      teams = yield* quizRepo
        .getTeams()
        .pipe(Effect.catchAll(() => Effect.succeed([] as ReadonlyArray<QuizTeam>)));
      const storedQuestions = yield* quizRepo
        .getQuestionsByRound(game.activeRound)
        .pipe(Effect.catchAll(() => Effect.succeed([] as ReadonlyArray<QuizQuestion>)));
      questions = storedQuestions.map(toPublicQuizQuestion);
      const answerGroups = yield* Effect.all(
        storedQuestions.map((q) =>
          quizRepo
            .getAnswersByQuestion(q.id)
            .pipe(Effect.catchAll(() => Effect.succeed([] as ReadonlyArray<QuizAnswer>))),
        ),
      );
      answers = answerGroups
        .flat()
        .map((answer) => toPublicQuizAnswer(answer, viewerUserId, game.status));
    }

    return { game, players, roles, questions, answers, teams };
  });

export const getInitialState = getInitialStateForUser();
