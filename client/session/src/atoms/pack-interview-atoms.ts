import { Effect, Schedule, Stream } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import type { Locale } from "@partyround/protocol-http";
import type { GameModeId } from "@partyround/schema";
import { briefTopicsFor } from "@partyround/protocol-library";
import { briefView } from "../library/interview-brief";
import {
  heard,
  initialInterview,
  said,
  turnOf,
  type InterviewState,
} from "../library/pack-interview";
import { sameProgress, WritingProgress, writingProgressAt } from "../library/writing-progress";
import { ApiClient } from "./api-client";

// One conversation per game, kept while the host moves between the chat and the editor. The
// host's own steps (hand edits, starting over) set it with the transitions in `pack-interview`.
export const packInterviewAtom = Atom.family((_gameId: GameModeId) =>
  Atom.make<InterviewState>(initialInterview).pipe(Atom.keepAlive),
);

/** Whether the plan's card in the chat shows every item or the first few. */
export const planExpandedAtom = Atom.family((_gameId: GameModeId) => Atom.make(false));

/** "Your pack so far", from the conversation as it stands. */
export const interviewBriefAtom = Atom.family((gameId: GameModeId) =>
  Atom.make((get) => briefView(get(packInterviewAtom(gameId)), briefTopicsFor(gameId))),
);

export interface InterviewTurnInput {
  readonly locale: Locale;
  // Absent to resend the last unanswered turn, or to open the conversation.
  readonly text?: string;
  // The host asked for the pack now; `text` then carries their request in their words.
  readonly writeNow?: boolean;
}

/** Sends the conversation with the host's new words and records the assistant's reply. */
export const interviewTurnAtom = Atom.family((gameId: GameModeId) =>
  ApiClient.runtime.fn(
    Effect.fnUntraced(function* (input: InterviewTurnInput, get: Atom.FnContext) {
      const state = packInterviewAtom(gameId);
      if (input.text !== undefined) get.set(state, said(get(state), input.text));
      const client = yield* ApiClient;
      const payload = turnOf(get(state), gameId, input.locale, input.writeNow === true);
      const reply = yield* client.library.interviewPack({ payload });
      get.set(state, heard(get(state), reply));
      return reply;
    }),
  ),
);

// Often enough that a step changes within half a second of its time.
const PROGRESS_TICK_MS = 500;

const idle = WritingProgress.cases.Idle.make({});

// Milliseconds since the turn began: zero at once, then one tick at a time.
const elapsed = Stream.make(0).pipe(
  Stream.concat(
    Stream.fromSchedule(Schedule.spaced(PROGRESS_TICK_MS)).pipe(
      Stream.map((ticks) => (ticks + 1) * PROGRESS_TICK_MS),
    ),
  ),
);

const progressWhileRunning = elapsed.pipe(
  Stream.map(writingProgressAt),
  Stream.changesWith(sameProgress),
);

const turnProgressAtom = Atom.family((gameId: GameModeId) =>
  Atom.make((get) =>
    get(interviewTurnAtom(gameId)).waiting ? progressWhileRunning : Stream.make(idle),
  ),
);

/** What the chat shows while a turn runs: typing dots, then the steps of writing a plan. */
export const writingProgressAtom = Atom.family((gameId: GameModeId) =>
  Atom.map(turnProgressAtom(gameId), (result) => AsyncResult.getOrElse(result, () => idle)),
);
