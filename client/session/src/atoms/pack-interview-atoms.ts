import { Effect } from "effect";
import { Atom } from "effect/reactivity";
import type { Locale } from "@partyround/protocol-http";
import type { GameModeId } from "@partyround/schema";
import {
  heard,
  initialInterview,
  said,
  turnOf,
  type InterviewState,
} from "../library/pack-interview";
import { ApiClient } from "./api-client";

// One conversation per game, kept while the host moves between the chat and the editor. The
// host's own steps (hand edits, starting over) set it with the transitions in `pack-interview`.
export const packInterviewAtom = Atom.family((_gameId: GameModeId) =>
  Atom.make<InterviewState>(initialInterview).pipe(Atom.keepAlive),
);

export interface InterviewTurnInput {
  readonly locale: Locale;
  // Absent to resend the last unanswered turn, or to open the conversation.
  readonly text?: string;
}

/** Sends the conversation with the host's new words and records the assistant's reply. */
export const interviewTurnAtom = Atom.family((gameId: GameModeId) =>
  ApiClient.runtime.fn(
    Effect.fnUntraced(function* (input: InterviewTurnInput, get: Atom.FnContext) {
      const state = packInterviewAtom(gameId);
      if (input.text !== undefined) get.set(state, said(get(state), input.text));
      const client = yield* ApiClient;
      const payload = turnOf(get(state), gameId, input.locale);
      const reply = yield* client.library.interviewPack({ payload });
      get.set(state, heard(get(state), reply));
      return reply;
    }),
  ),
);
