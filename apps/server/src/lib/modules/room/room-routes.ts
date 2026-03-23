import { Hono } from "hono";
import { Effect } from "effect";
import type { Env } from "../../../worker";
import { RoomService } from ".";
import { AuthService } from "../auth";
import { runWithLayer } from "../../run-effect";
import { QuizGeneratorService, makeQuizGeneratorLayer } from "../game/ai/quiz-generator";

type HonoEnv = { Bindings: Env; Variables: { layer: any } };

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

roomRoutes.post("/:code/generate-quiz", async (c) => {
  const code = c.req.param("code");
  const body = await c.req.json();
  const config = body.config;

  const quizLayer = makeQuizGeneratorLayer(c.env.ANTHROPIC_API_KEY);

  const result = await runWithLayer(
    Effect.gen(function* () {
      yield* Effect.log(`Generating quiz for room ${code}`);
      const generator = yield* QuizGeneratorService;
      const spec = yield* generator.generate({ config, excludeHashes: [] });
      return { questions: spec.questions, coverImagePrompt: spec.coverImagePrompt };
    }),
    quizLayer,
  );

  return c.json(result);
});
