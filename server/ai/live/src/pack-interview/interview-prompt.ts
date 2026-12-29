import type { InterviewMessage } from "@partyround/protocol-library";
import type { Locale } from "@partyround/protocol-http";

const LANGUAGE_NAMES: Record<Locale, string> = { en: "English", ru: "Russian" };
// The owner asked for "a few questions": past this many answers the model writes the plan.
export const MAX_INTERVIEW_ANSWERS = 4;
export const MAX_CHOICES = 4;

export interface InterviewPromptInput {
  readonly locale: Locale;
  readonly guide: string;
  readonly fields: string;
  readonly size: string;
  readonly messages: ReadonlyArray<InterviewMessage>;
  // The plan on the host's screen, in the shape the model writes, as JSON.
  readonly currentPlan: string | undefined;
  // What was wrong with the model's last plan, when this is a second try.
  readonly feedback: string | undefined;
}

const conversationRules = (locale: Locale) => {
  const language = LANGUAGE_NAMES[locale];
  return [
    "How the conversation works:",
    `- Write "message" and "choices" in ${language}, in one or two short, friendly sentences.`,
    "- Interview first. Ask ONE question at a time about who is playing (ages, how well they",
    "  know each other), the theme, the pack's language (English or Russian), how hard it",
    `  should be and how long the game should be. Skip what the host already told you; ask at`,
    `  most ${MAX_INTERVIEW_ANSWERS} questions in all.`,
    `- With each question put 2-${MAX_CHOICES} suggested answers in "choices", at most five words`,
    "  each. The host taps one or writes their own.",
    '- As soon as you know enough, or the host asks you to go ahead, write the whole pack in "plan".',
    '  Then "message" says in one sentence what you made and that they can ask for changes, and',
    '  "choices" holds 2-3 short change ideas such as "Make it harder".',
    '- When the host asks to change the plan, return the WHOLE revised pack in "plan", keep what',
    '  they did not ask to change, and say in "message" what changed.',
    '- When the host only asks something, answer in "message" and leave "plan" out.',
    "- Never mention JSON, fields or schemas to the host.",
  ];
};

const planRules = (input: InterviewPromptInput) => [
  'The pack ("plan"):',
  "- title: a short name for the pack, at most 60 characters, in the pack's language.",
  '- language: "en" or "ru"; every word of the pack is in it.',
  input.fields,
  `- ${input.size}`,
  "- No pictures.",
];

const OPENING =
  "(The host has just opened the chat. Greet them in a few words and ask your first question.)";

const transcriptOf = (messages: ReadonlyArray<InterviewMessage>) =>
  messages.length === 0
    ? [OPENING]
    : messages.map((message) => `${message.role === "user" ? "Host" : "You"}: ${message.text}`);

const answersOf = (messages: ReadonlyArray<InterviewMessage>) =>
  messages.filter((message) => message.role === "user").length;

const nudges = (input: InterviewPromptInput) => {
  const lines: Array<string> = [];
  const enoughAsked = answersOf(input.messages) >= MAX_INTERVIEW_ANSWERS;
  if (input.currentPlan === undefined && enoughAsked) {
    lines.push("You have asked enough questions: write the plan now.");
  }
  if (input.feedback !== undefined) {
    lines.push("Your last plan broke these rules. Return the whole plan again with them fixed:");
    lines.push(input.feedback);
  }
  return lines;
};

export const buildInterviewPrompt = (input: InterviewPromptInput): string =>
  [
    "You help a party host make a content pack for one game on PartyRound, a party game",
    "platform played on phones around a shared TV.",
    "",
    "The game:",
    input.guide,
    "",
    ...conversationRules(input.locale),
    "",
    ...planRules(input),
    "",
    ...(input.currentPlan === undefined ? [] : ["The host's current plan:", input.currentPlan, ""]),
    "Conversation so far:",
    ...transcriptOf(input.messages),
    ...nudges(input),
  ].join("\n");
