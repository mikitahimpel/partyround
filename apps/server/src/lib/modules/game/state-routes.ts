import { Effect } from "effect";
import type { Role, QuizQuestion, QuizAnswer, QuizTeam } from "@party-games/schema";
import { GameService } from "./game-service";
import { PlayerService } from "./player-service";
import { RoleRepository } from "./role-repository";
import { QuizRepository } from "./quiz-repository";

export const getInitialState = Effect.gen(function* () {
  const gameService = yield* GameService;
  const playerService = yield* PlayerService;
  const roleRepo = yield* RoleRepository;
  const quizRepo = yield* QuizRepository;

  const game = yield* gameService.get().pipe(Effect.catchAll(() => Effect.succeed(null)));
  const players = yield* playerService.getAll();

  let roles: ReadonlyArray<Role> = [];
  let questions: ReadonlyArray<QuizQuestion> = [];
  let answers: ReadonlyArray<QuizAnswer> = [];
  let teams: ReadonlyArray<QuizTeam> = [];

  if (game && game.activeRound !== null) {
    roles = yield* roleRepo
      .getAllByRound(game.activeRound)
      .pipe(Effect.catchAll(() => Effect.succeed([] as ReadonlyArray<Role>)));
    teams = yield* quizRepo
      .getTeams()
      .pipe(Effect.catchAll(() => Effect.succeed([] as ReadonlyArray<QuizTeam>)));
    questions = yield* quizRepo
      .getQuestionsByRound(game.activeRound)
      .pipe(Effect.catchAll(() => Effect.succeed([] as ReadonlyArray<QuizQuestion>)));
    const answerGroups = yield* Effect.all(
      questions.map((q) =>
        quizRepo
          .getAnswersByQuestion(q.id)
          .pipe(Effect.catchAll(() => Effect.succeed([] as ReadonlyArray<QuizAnswer>))),
      ),
    );
    answers = answerGroups.flat();
  }

  return { game, players, roles, questions, answers, teams };
});
