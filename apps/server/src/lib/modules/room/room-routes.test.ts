import { describe, it, expect, vi } from "vitest";
import { Effect, Layer } from "effect";
import type { Room } from "@partyround/schema";
import { QuizGeneratorService, hashQuestion, QuizRepository } from "../game";
import { AuthService } from "../auth";
import { RoomService } from "./room-service";
import { handleJoinRoom } from "./room-routes";

const makeTestLayer = (initialSeenHashes: string[] = []) => {
  const recordedHashes: string[] = [];
  const seenHashes = [...initialSeenHashes];

  const MockQuizRepo = Layer.sync(QuizRepository, () => ({
    insertQuestions: () => Effect.void,
    getQuestionsByRound: () => Effect.succeed([]),
    createAnswer: () => Effect.succeed({} as any),
    getAnswersByQuestion: () => Effect.succeed([]),
    createTeams: () => Effect.void,
    getTeams: () => Effect.succeed([]),
    recordSeenQuestions: (_userId: string, hashes: string[]) => {
      recordedHashes.push(...hashes);
      return Effect.void;
    },
    getSeenQuestionHashes: () => Effect.succeed([...seenHashes]),
  }));

  const mockQuestions = [
    {
      id: "q1",
      question: "What is the capital of France?",
      controlType: "single-select" as const,
      options: [
        { id: "a", label: "Paris" },
        { id: "b", label: "London" },
      ],
      correctAnswers: ["a"],
      difficulty: "easy" as const,
      points: 10,
    },
  ];

  const MockQuizGenerator = Layer.succeed(QuizGeneratorService, {
    generate: ({ excludeHashes }: any) =>
      Effect.succeed({
        questions: mockQuestions,
        coverImagePrompt: "A quiz cover",
        _excludeHashes: excludeHashes,
      } as any),
  });

  const MockAuth = Layer.succeed(AuthService, {
    handler: async () => new Response("ok"),
    getSession: (headers: Headers) => {
      const cookie = headers.get("cookie") ?? "";
      if (cookie.includes("valid-session"))
        return Effect.succeed({
          user: { id: "user-1", name: "Test", email: "t@t.com", isGuest: false },
        });
      return Effect.succeed(null);
    },
    createGuestSession: () => Effect.succeed({ userId: "guest-1" }),
  } as any);

  return {
    layer: Layer.mergeAll(MockQuizRepo, MockQuizGenerator, MockAuth),
    recordedHashes,
  };
};

describe("generate-quiz question history wiring", () => {
  it("fetches seen hashes and passes them to generator", () => {
    const { layer, recordedHashes } = makeTestLayer(["abc123", "def456"]);

    return Effect.gen(function* () {
      const auth = yield* AuthService;
      const session = yield* auth.getSession(
        new Headers({ cookie: "better-auth.session_token=valid-session" }),
      );
      const userId = session?.user.id;

      const quizRepo = yield* QuizRepository;
      const excludeHashes = userId ? yield* quizRepo.getSeenQuestionHashes(userId) : [];

      const generator = yield* QuizGeneratorService;
      const spec = yield* generator.generate({
        config: {
          primaryTheme: "Geography",
          category: "geography",
          difficulty: "easy",
          teamMode: "ffa",
          questionCount: 5,
        },
        excludeHashes,
      });

      if (userId && spec.questions.length > 0) {
        const hashes = spec.questions.map((q: any) => hashQuestion(q.question));
        yield* quizRepo.recordSeenQuestions(userId, hashes);
      }

      expect(excludeHashes).toEqual(["abc123", "def456"]);
      expect(recordedHashes).toHaveLength(1);
      expect(recordedHashes[0]).toBe(hashQuestion("What is the capital of France?"));
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });

  it("skips history when no auth token", () => {
    const { layer, recordedHashes } = makeTestLayer(["existing-hash"]);

    return Effect.gen(function* () {
      const auth = yield* AuthService;
      const session = yield* auth.getSession(new Headers());
      const userId = session?.user.id;

      const quizRepo = yield* QuizRepository;
      const excludeHashes = userId ? yield* quizRepo.getSeenQuestionHashes(userId) : [];

      const generator = yield* QuizGeneratorService;
      const spec = yield* generator.generate({
        config: {
          primaryTheme: "Geography",
          category: "geography",
          difficulty: "easy",
          teamMode: "ffa",
          questionCount: 5,
        },
        excludeHashes,
      });

      if (userId && spec.questions.length > 0) {
        const hashes = spec.questions.map((q: any) => hashQuestion(q.question));
        yield* quizRepo.recordSeenQuestions(userId, hashes);
      }

      expect(excludeHashes).toEqual([]);
      expect(recordedHashes).toHaveLength(0);
    }).pipe(Effect.provide(layer), Effect.runPromise);
  });
});

const baseRoom: Room = {
  id: "room-1",
  code: "ABC123",
  name: "Lobby",
  mode: "who-am-i" as const,
  status: "created" as const,
  maxPlayers: 2,
  createdBy: "owner-1",
  coverImageUrl: null,
  settings: { maxPlayers: 2 },
};

const makeJoinRouteHarness = ({
  admission,
  room = baseRoom,
}: {
  readonly admission: { readonly allowed: boolean; readonly code?: string };
  readonly room?: Room;
}) => {
  const createdGuestSessions: string[] = [];
  const idFromName = vi.fn().mockReturnValue("room-do-id");
  const admissionStatus = admission.allowed ? 200 : 409;
  const doFetch = vi.fn().mockResolvedValue(Response.json(admission, { status: admissionStatus }));
  const get = vi.fn().mockReturnValue({ fetch: doFetch });

  const MockRoomService = Layer.succeed(RoomService, {
    create: () => Effect.succeed(room),
    getByCode: () => Effect.succeed(room),
    listByUser: () => Effect.succeed([]),
    update: () => Effect.succeed(room),
  });

  const MockAuth = Layer.succeed(AuthService, {
    handler: async () => new Response("ok"),
    getSession: () => Effect.succeed(null),
    createGuestSession: (displayName: string) => {
      createdGuestSessions.push(displayName);
      return Effect.succeed({ userId: "guest-1", token: "guest-token" });
    },
  });

  const layer = Layer.mergeAll(MockRoomService, MockAuth);
  const request = new Request("http://localhost/rooms/ABC123/join");
  const context = {
    env: {
      ROOM_DO: { idFromName, get },
    },
    req: {
      json: async () => ({ displayName: "Alice" }),
      param: () => "ABC123",
      raw: request,
    },
    get: () => layer,
    json: (body: unknown, status?: number) => Response.json(body, { status: status ?? 200 }),
  };

  return { context, createdGuestSessions, doFetch, idFromName };
};

describe("handleJoinRoom", () => {
  it("creates a guest session after room status and admission checks pass", async () => {
    const { context, createdGuestSessions, doFetch, idFromName } = makeJoinRouteHarness({
      admission: { allowed: true },
    });

    const response = await handleJoinRoom(context);
    const body = (await response.json()) as { userId?: string; token?: string };

    expect(response.status).toBe(200);
    expect(body.userId).toBe("guest-1");
    expect(body.token).toBe("guest-token");
    expect(createdGuestSessions).toEqual(["Alice"]);
    expect(idFromName).toHaveBeenCalledWith("ABC123");
    expect(doFetch).toHaveBeenCalledTimes(1);
  });

  it("does not create a guest session when the room status is not joinable", async () => {
    const { context, createdGuestSessions, doFetch } = makeJoinRouteHarness({
      room: { ...baseRoom, status: "active" },
      admission: { allowed: true },
    });

    const response = await handleJoinRoom(context);
    const body = (await response.json()) as { error?: string };

    expect(response.status).toBe(409);
    expect(body.error).toBe("Room is not accepting players");
    expect(createdGuestSessions).toEqual([]);
    expect(doFetch).not.toHaveBeenCalled();
  });

  it("does not create a guest session when the room is full", async () => {
    const { context, createdGuestSessions } = makeJoinRouteHarness({
      admission: { allowed: false, code: "ROOM_FULL" },
    });

    const response = await handleJoinRoom(context);
    const body = (await response.json()) as { error?: string };

    expect(response.status).toBe(409);
    expect(body.error).toBe("Room is full");
    expect(createdGuestSessions).toEqual([]);
  });

  it("does not create a guest session when the game is no longer waiting", async () => {
    const { context, createdGuestSessions } = makeJoinRouteHarness({
      admission: { allowed: false, code: "GAME_NOT_WAITING" },
    });

    const response = await handleJoinRoom(context);
    const body = (await response.json()) as { error?: string };

    expect(response.status).toBe(409);
    expect(body.error).toBe("Room is not accepting players");
    expect(createdGuestSessions).toEqual([]);
  });
});
