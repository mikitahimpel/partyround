import { Hono } from "hono";
import { Effect, Layer } from "effect";
import type { Env } from "../../../worker";
import type { AiModelConfig } from "../game";
import { RoomService } from ".";
import { AuthService } from "../auth";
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

function getAiConfig(env: Env): AiModelConfig {
  if (env.GOOGLE_AI_API_KEY) {
    return { provider: "google", apiKey: env.GOOGLE_AI_API_KEY };
  }
  return { provider: "anthropic", apiKey: env.ANTHROPIC_API_KEY };
}

export const roomRoutes = new Hono<HonoEnv>();

roomRoutes.post("/", async (c) => {
  const body = await c.req.json();
  const token = c.req.header("Authorization")?.replace("Bearer ", "");

  const result = await runWithLayer(
    Effect.gen(function* () {
      const auth = yield* AuthService;
      if (!token) return yield* Effect.fail(new Error("Unauthorized"));
      const session = yield* auth.getSession(token);
      if (!session) return yield* Effect.fail(new Error("Unauthorized"));

      yield* Effect.log(`Creating room "${body.name}" for user ${session.user.id}`);

      const roomService = yield* RoomService;
      return yield* roomService.create({
        name: body.name,
        mode: body.mode,
        settings: body.settings,
        createdBy: session.user.id,
      });
    }),
    c.get("layer"),
  );

  return c.json(result, 201);
});

roomRoutes.get("/:code", async (c) => {
  const code = c.req.param("code");

  const result = await runWithLayer(
    Effect.gen(function* () {
      yield* Effect.log(`Fetching room by code: ${code}`);
      const roomService = yield* RoomService;
      return yield* roomService.getByCode(code);
    }),
    c.get("layer"),
  );

  return c.json(result);
});

roomRoutes.get("/", async (c) => {
  const token = c.req.header("Authorization")?.replace("Bearer ", "");

  const result = await runWithLayer(
    Effect.gen(function* () {
      const auth = yield* AuthService;
      if (!token) return yield* Effect.fail(new Error("Unauthorized"));
      const session = yield* auth.getSession(token);
      if (!session) return yield* Effect.fail(new Error("Unauthorized"));

      yield* Effect.log(`Listing rooms for user ${session.user.id}`);
      const roomService = yield* RoomService;
      return yield* roomService.listByUser(session.user.id);
    }),
    c.get("layer"),
  );

  return c.json(result);
});

roomRoutes.put("/:code", async (c) => {
  const code = c.req.param("code");
  const body = await c.req.json();
  const token = c.req.header("Authorization")?.replace("Bearer ", "");

  const result = await runWithLayer(
    Effect.gen(function* () {
      const auth = yield* AuthService;
      if (!token) return yield* Effect.fail(new Error("Unauthorized"));
      const session = yield* auth.getSession(token);
      if (!session) return yield* Effect.fail(new Error("Unauthorized"));

      yield* Effect.log(`Updating room ${code} by user ${session.user.id}`);

      const roomService = yield* RoomService;
      return yield* roomService.update(code, {
        name: body.name,
        status: body.status,
        settings: body.settings,
      });
    }),
    c.get("layer"),
  );

  return c.json(result);
});

roomRoutes.post("/:code/join", async (c) => {
  const code = c.req.param("code");
  const body = await c.req.json();
  const displayName = body.displayName ?? "Guest";

  const result = await runWithLayer(
    Effect.gen(function* () {
      yield* Effect.log(`Guest joining room ${code} as "${displayName}"`);

      const auth = yield* AuthService;
      const guestSession = yield* auth.createGuestSession(displayName);

      const roomService = yield* RoomService;
      const room = yield* roomService.getByCode(code);

      return {
        room,
        sessionToken: guestSession.sessionToken,
        userId: guestSession.userId,
      };
    }),
    c.get("layer"),
  );

  return c.json(result);
});

roomRoutes.post("/:code/suggest-roles", async (c) => {
  const body = await c.req.json();
  const theme: string | undefined = body.theme;

  const suggesterLayer = makeRoleSuggesterLayer(getAiConfig(c.env).apiKey);

  const result = await runWithLayer(
    Effect.gen(function* () {
      yield* Effect.log(`Suggesting roles for room ${c.req.param("code")}`);
      const suggester = yield* RoleSuggesterService;
      const suggestions = yield* suggester.suggest(theme);
      return { suggestions };
    }),
    suggesterLayer,
  );

  return c.json(result);
});

roomRoutes.post("/:code/generate-quiz", async (c) => {
  const code = c.req.param("code");
  const body = await c.req.json();
  const config = body.config;
  const token = c.req.header("Authorization")?.replace("Bearer ", "");

  const aiConfig = getAiConfig(c.env);
  const quizLayer = makeQuizGeneratorLayer(aiConfig);
  const coverLayer = makeCoverImageLayer(aiConfig.apiKey, c.env.IMAGES);
  const combinedLayer = Layer.merge(Layer.merge(quizLayer, coverLayer), c.get("layer"));

  const result = await runWithLayer(
    Effect.gen(function* () {
      yield* Effect.log(`Generating quiz for room ${code}`);

      const auth = yield* AuthService;
      let userId: string | undefined;
      if (token) {
        const session = yield* auth.getSession(token);
        if (session) userId = session.user.id;
      }

      const quizRepo = yield* QuizRepository;
      const excludeHashes = userId ? yield* quizRepo.getSeenQuestionHashes(userId) : [];

      const generator = yield* QuizGeneratorService;
      const spec = yield* generator.generate({ config, excludeHashes });

      if (userId && spec.questions.length > 0) {
        const hashes = spec.questions.map((q) => hashQuestion(q.question));
        yield* quizRepo.recordSeenQuestions(userId, hashes);
      }

      let coverImageUrl: string | undefined;
      if (spec.coverImagePrompt) {
        const coverService = yield* CoverImageService;
        coverImageUrl = yield* coverService.generate(spec.coverImagePrompt);
      }

      return { questions: spec.questions, coverImagePrompt: spec.coverImagePrompt, coverImageUrl };
    }),
    combinedLayer,
  );

  return c.json(result);
});
