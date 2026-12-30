import { Schema } from "effect";
import { contents } from "@partyround/games";
import { Locale } from "@partyround/protocol-http";
import {
  GameNightDraft,
  GameNightId,
  LibraryTitle,
  Pack,
  PackId,
  PackSource,
} from "@partyround/protocol-library";
import { GameModeId, MAX_NIGHT_GAMES, MIN_NIGHT_GAMES } from "@partyround/schema";

const Link = Schema.String.annotate({ description: "The item in the PartyRound web app" });

export const PackSummary = Schema.Struct({
  id: PackId,
  gameId: GameModeId,
  title: Schema.String,
  language: Locale,
  source: PackSource,
  items: Schema.Struct({ count: Schema.Int, unit: Schema.String }),
  link: Link,
});
export type PackSummary = typeof PackSummary.Type;

export const PackResult = Schema.Struct({ pack: Pack, link: Link });
export type PackResult = typeof PackResult.Type;

export const Deleted = Schema.Struct({ deleted: Schema.String, link: Link });

const settingsOf = <Id extends GameModeId>(gameId: Id) =>
  Schema.optional(contents[gameId].settings).annotate({
    description: "Round settings; leave out for the game's defaults",
  });

const savedRoundFor = <Id extends GameModeId>(gameId: Id) =>
  Schema.Struct({ gameId: Schema.Literal(gameId), packId: PackId, settings: settingsOf(gameId) });

const NewPackFields = { title: LibraryTitle, language: Locale };

// A round may bring its pack along; the pack is saved to the library before the night.
const newPackRoundFor = <Id extends GameModeId>(gameId: Id) =>
  Schema.Struct({
    gameId: Schema.Literal(gameId),
    newPack: Schema.Struct({ ...NewPackFields, content: contents[gameId].input }),
    settings: settingsOf(gameId),
  });

export const RoundInput = Schema.Union([
  savedRoundFor("who-am-i"),
  savedRoundFor("quiz"),
  savedRoundFor("signal"),
  savedRoundFor("board"),
  newPackRoundFor("who-am-i"),
  newPackRoundFor("quiz"),
  newPackRoundFor("signal"),
  newPackRoundFor("board"),
]).annotate({ description: "A saved pack by packId, or a new pack inline under newPack" });
export type RoundInput = typeof RoundInput.Type;

const NightDate = Schema.DateTimeUtcFromString.annotate({
  description: "When the night happens, as an ISO 8601 date-time",
});

export const NightInputFields = {
  title: LibraryTitle,
  date: Schema.optional(NightDate),
  notes: GameNightDraft.fields.notes,
  rounds: Schema.Array(RoundInput).check(Schema.isBetweenLength(MIN_NIGHT_GAMES, MAX_NIGHT_GAMES)),
};

const RoundView = Schema.Struct({
  gameId: GameModeId,
  packId: PackId,
  settings: Schema.optional(Schema.Unknown),
  packLink: Link,
});

export const NightView = Schema.Struct({
  id: GameNightId,
  title: Schema.String,
  date: Schema.optional(Schema.String),
  notes: Schema.optional(Schema.String),
  rounds: Schema.Array(RoundView),
  link: Link,
});
export type NightView = typeof NightView.Type;

export const SavedNight = Schema.Struct({
  night: NightView,
  newPacks: Schema.Array(PackSummary).annotate({ description: "Packs saved from newPack rounds" }),
});
export type SavedNight = typeof SavedNight.Type;

export const NightSummary = Schema.Struct({
  id: GameNightId,
  title: Schema.String,
  date: Schema.optional(Schema.String),
  games: Schema.Array(GameModeId),
  link: Link,
});
export type NightSummary = typeof NightSummary.Type;

export const StartedNightResult = Schema.Struct({
  code: Schema.String.annotate({ description: "The room's join code" }),
  hostLink: Schema.String.annotate({ description: "The host's room screen" }),
  joinLink: Schema.String.annotate({ description: "Players open this on their phones" }),
  tvLink: Schema.String.annotate({
    description: "Open on a TV; it shows a pairing code the host enters to put the room on it",
  }),
  night: Link,
});
export type StartedNightResult = typeof StartedNightResult.Type;
