import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, HttpApiMiddleware, HttpApiSchema } from "effect/http-api";
import { QueuedGame, Room, RoomSession } from "@partyround/schema";
import { ApiErrors, STRICT_PARSE_OPTIONS, strictPayload } from "@partyround/protocol-http";
import {
  CreatePackPayload,
  GameGuide,
  GameNight,
  GameNightDraft,
  GameNightId,
  GeneratedPack,
  GeneratePackPayload,
  LoadPackPayload,
  Pack,
  PackDraft,
  PackFilter,
  PackId,
  PackInterviewReply,
  PackInterviewTurn,
  QueuedGameId,
  ReorderQueuePayload,
  StartSessionPayload,
} from "./library";
import { RoomCodeParams } from "@partyround/protocol-room";
import { Authentication } from "@partyround/protocol-auth";

const packParams = { id: PackId };
const nightParams = { id: GameNightId };

const packEndpoints = [
  HttpApiEndpoint.get("guides", "/library/games", {
    success: Schema.Array(GameGuide),
    error: ApiErrors,
  }),
  HttpApiEndpoint.get("listPacks", "/packs", {
    query: PackFilter,
    success: Schema.Array(Pack),
    error: ApiErrors,
  }),
  HttpApiEndpoint.post("createPack", "/packs", {
    payload: CreatePackPayload,
    success: Pack,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.post("generatePack", "/packs/generate", {
    payload: GeneratePackPayload,
    success: GeneratedPack,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  // One turn of the conversation that makes a pack; nothing is saved until the host saves it.
  HttpApiEndpoint.post("interviewPack", "/packs/interview", {
    payload: PackInterviewTurn,
    success: PackInterviewReply,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.get("getPack", "/packs/:id", {
    params: packParams,
    success: Pack,
    error: ApiErrors,
  }),
  HttpApiEndpoint.put("updatePack", "/packs/:id", {
    params: packParams,
    payload: PackDraft,
    success: Pack,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.delete("deletePack", "/packs/:id", {
    params: packParams,
    success: HttpApiSchema.NoContent,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.post("duplicatePack", "/packs/:id/duplicate", {
    params: packParams,
    success: Pack,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
] as const;

const nightEndpoints = [
  HttpApiEndpoint.get("listNights", "/game-nights", {
    success: Schema.Array(GameNight),
    error: ApiErrors,
  }),
  HttpApiEndpoint.post("createNight", "/game-nights", {
    payload: GameNightDraft,
    success: GameNight,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.get("getNight", "/game-nights/:id", {
    params: nightParams,
    success: GameNight,
    error: ApiErrors,
  }),
  HttpApiEndpoint.put("updateNight", "/game-nights/:id", {
    params: nightParams,
    payload: GameNightDraft,
    success: GameNight,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.delete("deleteNight", "/game-nights/:id", {
    params: nightParams,
    success: HttpApiSchema.NoContent,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.post("startNight", "/game-nights/:id/start", {
    params: nightParams,
    success: Room,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
] as const;

const roomEndpoints = [
  HttpApiEndpoint.post("loadPack", "/rooms/:code/pack", {
    params: RoomCodeParams,
    payload: LoadPackPayload,
    success: HttpApiSchema.NoContent,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.post("nextGame", "/rooms/:code/next-game", {
    params: RoomCodeParams,
    success: Room,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  // The room keeps every game of the night it left, so stepping back returns to it as it was.
  HttpApiEndpoint.post("previousGame", "/rooms/:code/previous-game", {
    params: RoomCodeParams,
    success: Room,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  // Any game, one after another, with the table seated: the room's code, players and TV stay.
  HttpApiEndpoint.post("startSession", "/rooms/:code/sessions", {
    params: RoomCodeParams,
    payload: StartSessionPayload,
    success: RoomSession,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  // The room's queue: the games it plays next, in order.
  HttpApiEndpoint.post("queueGame", "/rooms/:code/queue", {
    params: RoomCodeParams,
    payload: StartSessionPayload,
    success: QueuedGame,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.put("reorderQueue", "/rooms/:code/queue", {
    params: RoomCodeParams,
    payload: ReorderQueuePayload,
    success: Schema.Array(QueuedGame),
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.delete("removeQueued", "/rooms/:code/queue/:id", {
    params: { ...RoomCodeParams, id: QueuedGameId },
    success: HttpApiSchema.NoContent,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.post("startNext", "/rooms/:code/queue/next", {
    params: RoomCodeParams,
    success: RoomSession,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.post("endSession", "/rooms/:code/sessions/current/end", {
    params: RoomCodeParams,
    success: RoomSession,
    error: ApiErrors,
  }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
] as const;

// Every library item belongs to one registered user; another user's item answers 404. Content is
// written by people and AI alike, so a payload the game refuses answers 400 with each field's path.
export const LibraryApi = HttpApiGroup.make("library")
  .add(...packEndpoints, ...nightEndpoints, ...roomEndpoints)
  .middleware(Authentication)
  .middleware(HttpApiMiddleware.ProblemDetails);
