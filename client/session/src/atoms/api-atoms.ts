import { Atom } from "effect/reactivity";
import { ApiClient } from "./api-client";

export const ROOMS_KEY = "rooms";

export const roomsAtom = ApiClient.query("rooms", "list", { reactivityKeys: [ROOMS_KEY] });

export const roomAtom = Atom.family((code: string) =>
  ApiClient.query("rooms", "get", { params: { code }, reactivityKeys: [ROOMS_KEY] }),
);

export const createRoomAtom = ApiClient.mutation("rooms", "create");
export const joinRoomAtom = ApiClient.mutation("rooms", "join");
export const generateQuizAtom = ApiClient.mutation("ai", "generateQuiz");
export const quizChatAtom = ApiClient.mutation("ai", "quizChat");
export const suggestRolesAtom = ApiClient.mutation("ai", "suggestRoles");
export const signalDeckAtom = ApiClient.mutation("ai", "signalDeck");
