import type { Locale } from "@partyround/protocol-http";
import {
  INTERVIEW_LIMITS,
  type InterviewBrief,
  type InterviewMessage,
  type PackDraft,
  type PackInterviewReply,
  type PackInterviewTurn,
} from "@partyround/protocol-library";
import type { GameModeId } from "@partyround/schema";

/**
 * The conversation that makes a pack, kept on the client and sent whole with every turn. The
 * plan is the pack as it stands: the assistant's latest one, or the host's own edits to it. The
 * brief is what the assistant has settled so far, from its latest reply.
 */
export interface InterviewState {
  readonly messages: ReadonlyArray<InterviewMessage>;
  readonly choices: ReadonlyArray<string>;
  readonly plan: PackDraft | undefined;
  readonly brief: InterviewBrief | undefined;
}

export const initialInterview: InterviewState = {
  messages: [],
  choices: [],
  plan: undefined,
  brief: undefined,
};

/** The host's words join the conversation; the old suggestions no longer apply. */
export const said = (state: InterviewState, text: string): InterviewState => ({
  ...state,
  messages: [...state.messages, { role: "user", text: text.trim() }],
  choices: [],
});

export const heard = (state: InterviewState, reply: PackInterviewReply): InterviewState => ({
  messages: [...state.messages, { role: "assistant", text: reply.message }],
  choices: reply.choices,
  plan: reply._tag === "Plan" ? reply.plan : state.plan,
  brief: reply.brief,
});

/** The host changed the plan by hand; the next turn revises their version. */
export const revised = (state: InterviewState, plan: PackDraft): InterviewState => ({
  ...state,
  plan,
});

// A failed turn leaves the host's last message unanswered, so it can be sent again as is.
export const awaitsReply = (state: InterviewState) => state.messages.at(-1)?.role === "user";

const isSendable = (message: InterviewMessage) => message.text.trim().length > 0;

// The server takes the latest messages only; the plan carries what earlier ones decided.
export const turnOf = (
  state: InterviewState,
  gameId: GameModeId,
  locale: Locale,
  writeNow = false,
): PackInterviewTurn => ({
  gameId,
  locale,
  ...(writeNow ? { writeNow } : {}),
  messages: state.messages
    .filter(isSendable)
    .map((message) => ({ ...message, text: message.text.slice(0, INTERVIEW_LIMITS.textMax) }))
    .slice(-INTERVIEW_LIMITS.messagesMax),
  ...(state.plan === undefined ? {} : { plan: state.plan }),
});
