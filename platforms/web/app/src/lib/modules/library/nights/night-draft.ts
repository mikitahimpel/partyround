import { Result, Schema } from "effect";
import { GameNightDraft, type GameNight, type Pack } from "@partyround/protocol-library";
import { MAX_NIGHT_GAMES, type GameModeId } from "@partyround/schema";
import type { FieldIssue } from "../pack-draft";

export interface DraftRound {
  key: number;
  gameId: GameModeId;
  packId: string;
  cycles?: number;
  /** A quiz round played as a topic grid of themes and prices. */
  topicGrid?: boolean;
}

export interface NightForm {
  title: string;
  scheduledFor: string;
  notes: string;
  rounds: Array<DraftRound>;
}

export { MAX_NIGHT_GAMES };

const pad = (value: number) => String(value).padStart(2, "0");

// `datetime-local` speaks the viewer's local time without a zone.
export const toLocalInput = (at: number | undefined) => {
  if (at === undefined) return "";
  const date = new Date(at);
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const fromLocalInput = (value: string) => {
  if (value === "") return undefined;
  const at = new Date(value).getTime();
  return Number.isNaN(at) ? undefined : at;
};

const cyclesOf = (settings: object | undefined) =>
  settings !== undefined && "cycles" in settings && typeof settings.cycles === "number"
    ? { cycles: settings.cycles }
    : {};

const topicGridOf = (settings: object | undefined) =>
  settings !== undefined && "topicGrid" in settings && settings.topicGrid === true
    ? { topicGrid: true }
    : {};

export const emptyNight = (): NightForm => ({ title: "", scheduledFor: "", notes: "", rounds: [] });

export const formOf = (night: GameNight): NightForm => ({
  title: night.title,
  scheduledFor: toLocalInput(night.scheduledFor),
  notes: night.notes ?? "",
  rounds: night.rounds.map((round, key) => ({
    key,
    gameId: round.gameId,
    packId: round.packId,
    ...cyclesOf(round.settings),
    ...topicGridOf(round.settings),
  })),
});

const settingsOf = (round: DraftRound) => {
  if (round.gameId === "signal" && round.cycles !== undefined) {
    return { settings: { cycles: round.cycles } };
  }
  if (round.gameId === "quiz" && round.topicGrid === true) return { settings: { topicGrid: true } };
  return {};
};

const roundPayload = (round: DraftRound) => ({
  gameId: round.gameId,
  packId: round.packId,
  ...settingsOf(round),
});

const missingPacks = (form: NightForm): ReadonlyArray<FieldIssue> =>
  form.rounds.flatMap((round, index) =>
    round.packId === "" ? [{ path: ["rounds", index], message: "Choose a pack" }] : [],
  );

export const checkNight = (
  form: NightForm,
): Result.Result<GameNightDraft, ReadonlyArray<FieldIssue>> => {
  if (form.title.trim() === "")
    return Result.fail([{ path: ["title"], message: "Name the night" }]);
  if (form.rounds.length === 0)
    return Result.fail([{ path: [], message: "Add at least one game" }]);
  const missing = missingPacks(form);
  if (missing.length > 0) return Result.fail(missing);
  const scheduledFor = fromLocalInput(form.scheduledFor);
  const notes = form.notes.trim();
  const draft = {
    title: form.title.trim(),
    ...(scheduledFor === undefined ? {} : { scheduledFor }),
    ...(notes === "" ? {} : { notes }),
    rounds: form.rounds.map(roundPayload),
  };
  return Schema.decodeUnknownResult(GameNightDraft)(draft).pipe(
    Result.mapError((error) => [{ path: [], message: error.message }]),
  );
};

export const moveRound = (rounds: Array<DraftRound>, index: number, offset: -1 | 1) => {
  const target = index + offset;
  if (target < 0 || target >= rounds.length) return rounds;
  const next = [...rounds];
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
};

export const packsFor = (packs: ReadonlyArray<Pack>, gameId: GameModeId) =>
  packs.filter((pack) => pack.gameId === gameId);
