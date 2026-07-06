import { Hono } from "hono";
import { Cause, Effect, Exit, Layer } from "effect";
import type { Env } from "../../../env";
import type { Room } from "@partyround/schema";
import { RoomFullError, RoomNotAcceptingPlayersError, RoomService } from ".";
import { AuthService, UnauthorizedError } from "../auth";
import { DatabaseError, requireAuth, getAiConfig } from "../../core";
import { runWithLayerForHono } from "../../run-effect";
import { QuizRepository } from "../game/quiz-repository";

type HonoEnv = { Bindings: Env; Variables: { layer: any } };

export const roomRoutes = new Hono<HonoEnv>();
type RoomRouteContext = any;

const JOINABLE_ROOM_STATUSES = new Set<Room["status"]>(["created", "open"]);

type AdmissionResponse = {
  readonly allowed?: boolean;
  readonly code?: string;
  readonly message?: string;
  readonly activePlayers?: number;
  readonly maxPlayers?: number;
  readonly roomStatus?: Room["status"];
  readonly gameStatus?: string | null;
};

const runJoinWithLayerForHono = async <A>(
  c: RoomRouteContext,
  effect: Effect.Effect<A, unknown, any>,
  layer: Layer.Layer<any, any, any>,
): Promise<Response> => {
  const exit = await Effect.runPromiseExit(
    effect.pipe(Effect.provide(layer)) as Effect.Effect<A, unknown, never>,
  );

  if (Exit.isSuccess(exit)) {
    return c.json(exit.value);
  }

  const error = Cause.squash(exit.cause);
  const tag = (error as any)?._tag;

  if (tag === "RoomFullError") {
    return c.json({ error: "Room is full" }, 409);
  }
  if (tag === "RoomNotAcceptingPlayersError") {
    return c.json({ error: "Room is not accepting players" }, 409);
  }

  return runWithLayerForHono(c, Effect.fail(error), layer);
};

const ensureRoomStatusAcceptsPlayers = (room: Room) =>
  JOINABLE_ROOM_STATUSES.has(room.status)
    ? Effect.succeed(room)
    : Effect.fail(new RoomNotAcceptingPlayersError({ code: room.code, status: room.status }));

const fetchAdmission = (c: RoomRouteContext, code: string) =>
  Effect.tryPromise({
    try: async () => {
      const id = c.env.ROOM_DO.idFromName(code);
      const stub = c.env.ROOM_DO.get(id);
      const url = new URL(
        `/ws/room/${encodeURIComponent(code)}/admission`,
        c.req.raw.url,
      ).toString();
      const response = await stub.fetch(new Request(url));
      if (response.status !== 200 && response.status !== 409) {
        throw new Error(`Room admission check failed with status ${response.status}`);
      }
      return (await response.json()) as AdmissionResponse;
    },
    catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
  });

const ensureAdmissionAcceptsPlayers = (code: string, admission: AdmissionResponse) => {
  if (admission.allowed) return Effect.void;
  if (admission.code === "ROOM_FULL") {
    return Effect.fail(new RoomFullError({ code }));
  }
  return Effect.fail(new RoomNotAcceptingPlayersError({ code }));
};

const getOwnedRoom = (code: string, headers: Headers) =>
  Effect.gen(function* () {
    const user = yield* requireAuth(headers);
    const roomService = yield* RoomService;
    const room = yield* roomService.getByCode(code);
    if (room.createdBy !== user.id) {
      return yield* Effect.fail(new UnauthorizedError({ message: "Not allowed for this room" }));
    }
    return { user, room, roomService };
  });

export const handleCreateRoom = async (c: RoomRouteContext) => {
  const body = await c.req.json();

  return runWithLayerForHono(
    c,
    Effect.gen(function* () {
      const user = yield* requireAuth(c.req.raw.headers);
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
};

export const handleGetRoom = async (c: RoomRouteContext) =>
  runWithLayerForHono(
    c,
    Effect.flatMap(RoomService, (s) => s.getByCode(c.req.param("code"))),
    c.get("layer"),
  );

export const handleListRooms = async (c: RoomRouteContext) => {
  return runWithLayerForHono(
    c,
    Effect.gen(function* () {
      const user = yield* requireAuth(c.req.raw.headers);
      const roomService = yield* RoomService;
      return yield* roomService.listByUser(user.id);
    }),
    c.get("layer"),
  );
};

export const handleUpdateRoom = async (c: RoomRouteContext) => {
  const body = await c.req.json();

  return runWithLayerForHono(
    c,
    Effect.gen(function* () {
      const { roomService } = yield* getOwnedRoom(c.req.param("code"), c.req.raw.headers);
      return yield* roomService.update(c.req.param("code"), body);
    }),
    c.get("layer"),
  );
};

export const handleJoinRoom = async (c: RoomRouteContext) => {
  const body = await c.req.json();

  return runJoinWithLayerForHono(
    c,
    Effect.gen(function* () {
      const code = c.req.param("code");
      const roomService = yield* RoomService;
      const room = yield* roomService.getByCode(code);
      yield* ensureRoomStatusAcceptsPlayers(room);
      const admission = yield* fetchAdmission(c, code);
      yield* ensureAdmissionAcceptsPlayers(code, admission);
      const auth = yield* AuthService;
      const guestSession = yield* auth.createGuestSession(body.displayName ?? "Guest");
      return { room, userId: guestSession.userId, token: guestSession.token };
    }),
    c.get("layer"),
  );
};

export const handleSuggestRoles = async (c: RoomRouteContext) => {
  const body = await c.req.json();
  const aiConfig = getAiConfig(c.env);
  if (!aiConfig) return c.json({ error: "AI provider not configured" }, 503);

  const { makeAiModelLayer } = await import("../game/ai/model-layer");
  const { RoleSuggesterService, makeRoleSuggesterLayer } =
    await import("../game/ai/role-suggester");
  const layer = Layer.merge(makeRoleSuggesterLayer(), c.get("layer")).pipe(
    Layer.provide(makeAiModelLayer(aiConfig)),
  );

  return runWithLayerForHono(
    c,
    Effect.gen(function* () {
      yield* getOwnedRoom(c.req.param("code"), c.req.raw.headers);
      return yield* Effect.flatMap(RoleSuggesterService, (s) => s.suggest(body.theme));
    }),
    layer,
  );
};

export const handleGenerateQuiz = async (c: RoomRouteContext) => {
  const body = await c.req.json();

  const aiConfig = getAiConfig(c.env);
  if (!aiConfig) return c.json({ error: "AI provider not configured" }, 503);

  const { makeAiModelLayer } = await import("../game/ai/model-layer");
  const { CoverImageService, makeCoverImageLayer } = await import("../game/ai/cover-image");
  const { QuizGeneratorService, hashQuestion, makeQuizGeneratorLayer } =
    await import("../game/ai/quiz-generator");
  const layer = Layer.merge(
    Layer.merge(makeQuizGeneratorLayer(), makeCoverImageLayer(c.env.IMAGES)),
    c.get("layer"),
  ).pipe(Layer.provide(makeAiModelLayer(aiConfig)));

  const locale = typeof body.locale === "string" ? body.locale : "en";

  return runWithLayerForHono(
    c,
    Effect.gen(function* () {
      const { user } = yield* getOwnedRoom(c.req.param("code"), c.req.raw.headers);
      const quizRepo = yield* QuizRepository;

      const excludeHashes = yield* quizRepo.getSeenQuestionHashes(user.id);
      const spec = yield* Effect.flatMap(QuizGeneratorService, (s) =>
        s.generate({ config: body.config, excludeHashes, locale }),
      );

      if (spec.questions.length > 0) {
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
};

export const handleQuizChat = async (c: RoomRouteContext) => {
  const body = await c.req.json();

  const aiConfig = getAiConfig(c.env);
  if (!aiConfig) return c.json({ error: "AI provider not configured" }, 503);

  const { makeAiModelLayer } = await import("../game/ai/model-layer");
  const { QuizChatService, makeQuizChatLayer } = await import("../game/ai/quiz-chat");
  const layer = Layer.merge(makeQuizChatLayer(), c.get("layer")).pipe(
    Layer.provide(makeAiModelLayer(aiConfig)),
  );

  const locale = typeof body.locale === "string" ? body.locale : "en";
  const messages = Array.isArray(body.messages) ? body.messages : [];

  return runWithLayerForHono(
    c,
    Effect.gen(function* () {
      yield* getOwnedRoom(c.req.param("code"), c.req.raw.headers);
      return yield* Effect.flatMap(QuizChatService, (s) =>
        s.chat({
          messages,
          currentQuestions: body.currentQuestions,
          config: body.config,
          locale,
        }),
      );
    }),
    layer,
  );
};

roomRoutes.post("/", handleCreateRoom);
roomRoutes.get("/:code", handleGetRoom);
roomRoutes.get("/", handleListRooms);
roomRoutes.put("/:code", handleUpdateRoom);
roomRoutes.post("/:code/join", handleJoinRoom);
roomRoutes.post("/:code/suggest-roles", handleSuggestRoles);
roomRoutes.post("/:code/generate-quiz", handleGenerateQuiz);
roomRoutes.post("/:code/quiz-chat", handleQuizChat);
