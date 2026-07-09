import { Hono } from "hono";
import { Cause, Effect, Exit, Layer } from "effect";
import type { Env } from "../../../env";
import type { Room } from "@partyround/schema";
import { AiRateLimitError, RoomFullError, RoomNotAcceptingPlayersError, RoomService } from ".";
import { AuthService, UnauthorizedError } from "../auth";
import { DatabaseError, requireAuth, getAiConfig } from "../../core";
import { runWithLayerForHono } from "../../run-effect";
import { QuizRepository } from "../game";
import {
  CreateRoomBody,
  GenerateQuizBody,
  JoinRoomBody,
  QuizChatBody,
  readValidatedJson,
  SuggestRolesBody,
  UpdateRoomBody,
} from "./room-request-validation";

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

const runRoomWithLayerForHono = async <A>(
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
  if (tag === "AiRateLimitError") {
    const retryAfterSeconds = Math.max(1, Number((error as any).retryAfterSeconds) || 1);
    const response = c.json({ error: "Too many AI requests", retryAfterSeconds }, 429);
    response.headers.set("Retry-After", String(retryAfterSeconds));
    return response;
  }

  return runWithLayerForHono(c, Effect.fail(error), layer);
};

type AiQuotaAction = "suggest-roles" | "generate-quiz" | "quiz-chat";

const consumeAiQuota = (c: RoomRouteContext, userId: string, action: AiQuotaAction) =>
  Effect.tryPromise({
    try: async () => {
      const id = c.env.ROOM_DO.idFromName(`ai-quota:${userId}`);
      const stub = c.env.ROOM_DO.get(id);
      const url = new URL(`/internal/ai-quota/${action}`, c.req.raw.url);
      const response = await stub.fetch(new Request(url, { method: "POST" }));
      if (response.status === 429) {
        const body = (await response.json().catch(() => ({}))) as {
          readonly retryAfterSeconds?: number;
        };
        throw new AiRateLimitError({
          retryAfterSeconds: Math.max(1, body.retryAfterSeconds ?? 60),
        });
      }
      if (!response.ok) {
        throw new DatabaseError({
          message: `AI quota check failed with status ${response.status}`,
        });
      }
    },
    catch: (error): AiRateLimitError | DatabaseError => {
      if (error instanceof AiRateLimitError) return error;
      if (error instanceof DatabaseError) return error;
      return new DatabaseError({ message: String(error) });
    },
  });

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
  const parsed = await readValidatedJson(c, CreateRoomBody);
  if (!parsed.ok) return parsed.response;
  const body = parsed.value;

  return runRoomWithLayerForHono(
    c,
    Effect.gen(function* () {
      const user = yield* requireAuth(c.req.raw.headers);
      if (user.isGuest) {
        return yield* Effect.fail(
          new UnauthorizedError({ message: "Guest users cannot create rooms" }),
        );
      }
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
  return runRoomWithLayerForHono(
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
  const parsed = await readValidatedJson(c, UpdateRoomBody);
  if (!parsed.ok) return parsed.response;
  const body = parsed.value;

  return runRoomWithLayerForHono(
    c,
    Effect.gen(function* () {
      const { roomService } = yield* getOwnedRoom(c.req.param("code"), c.req.raw.headers);
      return yield* roomService.update(c.req.param("code"), body);
    }),
    c.get("layer"),
  );
};

export const handleJoinRoom = async (c: RoomRouteContext) => {
  const parsed = await readValidatedJson(c, JoinRoomBody, 4 * 1024);
  if (!parsed.ok) return parsed.response;
  const body = parsed.value;

  return runRoomWithLayerForHono(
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
  const parsed = await readValidatedJson(c, SuggestRolesBody, 8 * 1024);
  if (!parsed.ok) return parsed.response;
  const body = parsed.value;
  const aiConfig = getAiConfig(c.env);
  if (!aiConfig) return c.json({ error: "AI provider not configured" }, 503);

  const { makeAiModelLayer, RoleSuggesterService, makeRoleSuggesterLayer } =
    await import("../game");
  const layer = Layer.merge(makeRoleSuggesterLayer(), c.get("layer")).pipe(
    Layer.provide(makeAiModelLayer(aiConfig)),
  );

  return runRoomWithLayerForHono(
    c,
    Effect.gen(function* () {
      const { user } = yield* getOwnedRoom(c.req.param("code"), c.req.raw.headers);
      yield* consumeAiQuota(c, user.id, "suggest-roles");
      return yield* Effect.flatMap(RoleSuggesterService, (s) => s.suggest(body.theme));
    }),
    layer,
  );
};

export const handleGenerateQuiz = async (c: RoomRouteContext) => {
  const parsed = await readValidatedJson(c, GenerateQuizBody);
  if (!parsed.ok) return parsed.response;
  const body = parsed.value;

  const aiConfig = getAiConfig(c.env);
  if (!aiConfig) return c.json({ error: "AI provider not configured" }, 503);

  const {
    makeAiModelLayer,
    CoverImageService,
    makeCoverImageLayer,
    QuizGeneratorService,
    hashQuestion,
    makeQuizGeneratorLayer,
  } = await import("../game");
  const layer = Layer.merge(
    Layer.merge(makeQuizGeneratorLayer(), makeCoverImageLayer(c.env.IMAGES)),
    c.get("layer"),
  ).pipe(Layer.provide(makeAiModelLayer(aiConfig)));

  const locale = typeof body.locale === "string" ? body.locale : "en";

  return runRoomWithLayerForHono(
    c,
    Effect.gen(function* () {
      const { user } = yield* getOwnedRoom(c.req.param("code"), c.req.raw.headers);
      yield* consumeAiQuota(c, user.id, "generate-quiz");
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
  const parsed = await readValidatedJson(c, QuizChatBody, 128 * 1024);
  if (!parsed.ok) return parsed.response;
  const body = parsed.value;

  const aiConfig = getAiConfig(c.env);
  if (!aiConfig) return c.json({ error: "AI provider not configured" }, 503);

  const { makeAiModelLayer, QuizChatService, makeQuizChatLayer } = await import("../game");
  const layer = Layer.merge(makeQuizChatLayer(), c.get("layer")).pipe(
    Layer.provide(makeAiModelLayer(aiConfig)),
  );

  const locale = typeof body.locale === "string" ? body.locale : "en";
  const messages = body.messages;

  return runRoomWithLayerForHono(
    c,
    Effect.gen(function* () {
      const { user } = yield* getOwnedRoom(c.req.param("code"), c.req.raw.headers);
      yield* consumeAiQuota(c, user.id, "quiz-chat");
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
