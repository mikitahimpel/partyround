import { Option } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import type { Room } from "@partyround/schema";
import { ApiClient } from "./api-client";
import { forViewer, keptFamily, keptQuery } from "./query-cache";

export const ROOMS_KEY = "rooms";

export const roomsAtom = forViewer(
  ApiClient.query("rooms", "list", { reactivityKeys: [ROOMS_KEY], ...keptQuery }),
);

export const roomAtom = keptFamily((code: string) =>
  forViewer(
    ApiClient.query("rooms", "get", {
      params: { code },
      reactivityKeys: [ROOMS_KEY],
      ...keptQuery,
    }),
  ),
);

// Invalidated when a game of the room finishes, so its played games and scores reload.
export const ROOM_SESSIONS_KEY = "room-sessions";

/** The games a room played, first to last, each with its scores once it finished. */
export const roomSessionsAtom = keptFamily((code: string) =>
  forViewer(
    ApiClient.query("rooms", "sessions", {
      params: { code },
      reactivityKeys: [ROOMS_KEY, ROOM_SESSIONS_KEY],
      ...keptQuery,
    }),
  ),
);

/** Whether a code is a TV's pairing code: the join page's answer to a code that is no room's. */
export const pairingCodeCheckAtom = keptFamily((code: string) =>
  ApiClient.query("displays", "isPairingCode", { params: { code }, ...keptQuery }),
);

export const createRoomAtom = ApiClient.mutation("rooms", "create");

/** The room a create just answered with, kept so its page can open without asking again. */
export const createdRoomAtom = Atom.family((_code: string) =>
  Atom.make(Option.none<Room>()).pipe(Atom.keepAlive),
);

/**
 * The room for its page: the server's answer once it has one, and until then the room the
 * create returned, so the page and its socket start as soon as the create succeeds.
 */
export const roomViewAtom = Atom.family((code: string) =>
  Atom.make((get) => {
    const fetched = get(roomAtom(code));
    if (AsyncResult.isSuccess(fetched) || AsyncResult.isFailure(fetched)) return fetched;
    const created = get(createdRoomAtom(code));
    if (Option.isNone(created)) return fetched;
    return AsyncResult.success(created.value);
  }),
);
export const joinRoomAtom = ApiClient.mutation("rooms", "join");
// A guest token the server still accepts comes back with the same id and a full lifetime.
export const renewGuestTokenAtom = ApiClient.mutation("session", "renewGuestToken");
export const generateQuizAtom = ApiClient.mutation("ai", "generateQuiz");
export const quizChatAtom = ApiClient.mutation("ai", "quizChat");
export const suggestRolesAtom = ApiClient.mutation("ai", "suggestRoles");
