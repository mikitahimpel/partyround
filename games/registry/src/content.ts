import { Schema } from "effect";
import type { AnyGameContent, GameAction, GameContent } from "@partyround/game-sdk";
import { BoardContent } from "@partyround/game-board";
import { QuizContent } from "@partyround/game-quiz";
import { SignalContent } from "@partyround/game-signal";
import { WhoAmIContent } from "@partyround/game-who-am-i";
import { GameModeId } from "@partyround/schema";
import type { Games } from "./games";

type ContentFor<Id extends GameModeId> = GameContent<Id, any, any, GameAction<Games[Id]>>;

// A new game offers packs by adding its content module here.
export const contents = {
  "who-am-i": WhoAmIContent,
  quiz: QuizContent,
  signal: SignalContent,
  board: BoardContent,
} as const satisfies { readonly [Id in GameModeId]: ContentFor<Id> };

export type Contents = typeof contents;

export const contentFor = (gameId: GameModeId): AnyGameContent => contents[gameId];

const bodyOf = <Id extends GameModeId>(gameId: Id) =>
  Schema.Struct({ gameId: Schema.Literal(gameId), content: contents[gameId].content });

const settingsOf = <Id extends GameModeId>(gameId: Id) =>
  Schema.Struct({
    gameId: Schema.Literal(gameId),
    settings: Schema.optional(contents[gameId].settings),
  });

// A pack's material, checked by its own game's `PackContent`; `gameId` picks the game.
export const PackBody = Schema.Union([
  bodyOf("who-am-i"),
  bodyOf("quiz"),
  bodyOf("signal"),
  bodyOf("board"),
]);
export type PackBody = typeof PackBody.Type;

export const RoundSettingsBody = Schema.Union([
  settingsOf("who-am-i"),
  settingsOf("quiz"),
  settingsOf("signal"),
  settingsOf("board"),
]);
export type RoundSettingsBody = typeof RoundSettingsBody.Type;

const NO_SETTINGS = {};

// Every game's round settings are all optional, so a round without settings decodes as `{}`.
const settingsFor = (body: PackBody, round: RoundSettingsBody | undefined) =>
  round !== undefined && round.gameId === body.gameId
    ? (round.settings ?? NO_SETTINGS)
    : NO_SETTINGS;

export const setupActions = (body: PackBody, round?: RoundSettingsBody): ReadonlyArray<unknown> =>
  contentFor(body.gameId).toConfigure(body.content, settingsFor(body, round));
