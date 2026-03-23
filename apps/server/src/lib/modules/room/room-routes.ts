import { Hono } from "hono";
import { Effect, Layer } from "effect";
import type { Env } from "../../../worker";
import { RoomService } from ".";
import { AuthService } from "../auth";
import { requireAuth, optionalAuth, getAiConfig } from "../../core";
import { runWithLayer } from "../../run-effect";
import {
  QuizGeneratorService,
  makeQuizGeneratorLayer,
  hashQuestion,
  QuizRepository,
  RoleSuggesterService,
  makeRoleSuggesterLayer,
  CoverImageService,
  makeCoverImageLayer,
} from "../game";

type HonoEnv = { Bindings: Env; Variables: { layer: any } };

export const roomRoutes = new Hono<HonoEnv>();

roomRoutes.post("/", async (c) => {
  const body = await c.req.json();
  const token = c.req.header("Authorization")?.replace("Bearer ", "");

  const result = await runWithLayer(
    Effect.gen(function* () {
      const user = yield* requireAuth(token);
      const roomService = yield* RoomService;
      return yield* roomService.create({
        name: body.name,
        mode: body.mode,
        settings: body.settings,
        createdBy: user.id,
      });
    }),
    c.get("layer"),
  );

  return c.json(result, 201);
});

roomRoutes.get("/:code", async (c) => {
  const result = await runWithLayer(
    Effect.flatMap(RoomService, (s) => s.getByCode(c.req.param("code"))),
    c.get("layer"),
  );
  return c.json(result);
});

roomRoutes.get("/", async (c) => {
  const token = c.req.header("Authorization")?.replace("Bearer ", "");

  const result = await runWithLayer(
    Effect.gen(function* () {
      const user = yield* requireAuth(token);
      const roomService = yield* RoomService;
      return yield* roomService.listByUser(user.id);
    }),
    c.get("layer"),
  );

  return c.json(result);
});

roomRoutes.put("/:code", async (c) => {
  const token = c.req.header("Authorization")?.replace("Bearer ", "");
  const body = await c.req.json();

  const result = await runWithLayer(
    Effect.gen(function* () {
      yield* requireAuth(token);
      const roomService = yield* RoomService;
      return yield* roomService.update(c.req.param("code"), body);
    }),
    c.get("layer"),
  );

  return c.json(result);
});

roomRoutes.post("/:code/join", async (c) => {
  const body = await c.req.json();

  const result = await runWithLayer(
    Effect.gen(function* () {
      const auth = yield* AuthService;
      const guestSession = yield* auth.createGuestSession(body.displayName ?? "Guest");
      const roomService = yield* RoomService;
      const room = yield* roomService.getByCode(c.req.param("code"));
      return { room, sessionToken: guestSession.sessionToken, userId: guestSession.userId };
    }),
    c.get("layer"),
  );

  return c.json(result);
});

roomRoutes.post("/:code/suggest-roles", async (c) => {
  const body = await c.req.json();
  const layer = makeRoleSuggesterLayer(getAiConfig(c.env).apiKey);

  const result = await runWithLayer(
    Effect.flatMap(RoleSuggesterService, (s) => s.suggest(body.theme)),
    layer,
  );

  return c.json({ suggestions: result });
});

roomRoutes.post("/:code/generate-quiz", async (c) => {
  const body = await c.req.json();
  const token = c.req.header("Authorization")?.replace("Bearer ", "");
  const aiConfig = getAiConfig(c.env);

  const layer = Layer.merge(
    Layer.merge(
      makeQuizGeneratorLayer(aiConfig),
      makeCoverImageLayer(aiConfig.apiKey, c.env.IMAGES),
    ),
    c.get("layer"),
  );

  const result = await runWithLayer(
    Effect.gen(function* () {
      const user = yield* optionalAuth(token);
      const quizRepo = yield* QuizRepository;

      const excludeHashes = user ? yield* quizRepo.getSeenQuestionHashes(user.id) : [];
      const spec = yield* Effect.flatMap(QuizGeneratorService, (s) =>
        s.generate({ config: body.config, excludeHashes }),
      );

      if (user && spec.questions.length > 0) {
        yield* quizRepo.recordSeenQuestions(
          user.id,
          spec.questions.map((q) => hashQuestion(q.question)),
        );
      }

      let coverImageUrl: string | undefined;
      if (spec.coverImagePrompt) {
        coverImageUrl = yield* Effect.flatMap(CoverImageService, (s) =>
          s.generate(spec.coverImagePrompt!),
        );
      }

      return { questions: spec.questions, coverImagePrompt: spec.coverImagePrompt, coverImageUrl };
    }),
    layer,
  );

  return c.json(result);
});
