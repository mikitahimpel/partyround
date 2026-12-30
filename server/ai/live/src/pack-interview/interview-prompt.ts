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
  // Set when every pack of the game has this many items; the host cannot choose a length.
  readonly fixedCount: number | undefined;
  readonly naming: string | undefined;
  readonly messages: ReadonlyArray<InterviewMessage>;
  // The plan on the host's screen, in the shape the model writes, as JSON.
  readonly currentPlan: string | undefined;
  // The host pressed "Write the pack now": the plan comes this turn, whatever is still open.
  readonly writeNow: boolean;
  // What was wrong with the model's last plan, when this is a second try.
  readonly feedback: string | undefined;
}

// A game that fixes its pack's size leaves the host nothing to choose about length.
const topicsToAsk = (fixedCount: number | undefined) =>
  fixedCount === undefined
    ? [
        "  know each other), the theme, the pack's language (English or Russian), how hard it",
        "  should be and how long the game should be.",
      ]
    : [
        "  know each other), the theme, the pack's language (English or Russian) and how hard it",
        "  should be; never how long the game should be.",
      ];

const fixedSizeRules = (fixedCount: number | undefined) =>
  fixedCount === undefined
    ? []
    : [
        `- Every pack of this game has exactly ${fixedCount} items. When the host asks for`,
        '  another size, say so plainly in "message" before writing anything, and do not offer',
        "  a smaller pack.",
      ];

const conversationRules = (input: InterviewPromptInput) => {
  const language = LANGUAGE_NAMES[input.locale];
  return [
    "How the conversation works:",
    `- Write "message" and "choices" in ${language}, in one or two short, friendly sentences.`,
    ...(input.naming === undefined ? [] : [`- ${input.naming}`]),
    "- Interview first. Ask ONE question at a time about who is playing (ages, how well they",
    ...topicsToAsk(input.fixedCount),
    `  Skip what the host already told you; ask at most ${MAX_INTERVIEW_ANSWERS} questions in all.`,
    ...fixedSizeRules(input.fixedCount),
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

// The client shows the brief beside the chat as "Your pack so far", so its words are the host's.
const briefRules = (locale: Locale) => [
  'The brief ("brief"), filled on every turn:',
  '- "entries": one per topic: "players" (who plays), "theme", "language" (the pack\'s),',
  '  "difficulty" and "length". Each has a "status" and, unless open, what is known:',
  '  - "decided": the host said it, or it is plain from what they said.',
  '  - "assumed": your default that stands unless the host says otherwise, such as a usual',
  "    length for the game. Use it only for topics you will not ask about.",
  '  - "open": nothing known yet; leave the value out.',
  '- For "length" put the number of items in "count" (a whole number, such as 12).',
  '- For "language" put the pack\'s language in "language": "en" or "ru".',
  `- For every other topic put "value": at most five words, in ${LANGUAGE_NAMES[locale]}, the`,
  "  language the host talks in, even when the pack is in another language.",
  '- "asking": the topic your message asks about, or null when it asks none.',
  '- "readyToWrite": true once you could write a good pack from what you know.',
];

const planRules = (input: InterviewPromptInput) => [
  'The pack ("plan"):',
  "- title: a short name for the pack, at most 60 characters, in the pack's language.",
  '- language: "en" or "ru"; every word of the pack is in it.',
  input.fields,
  `- ${input.size}`,
  "- No pictures.",
  "- Before you answer, reread every question as a player would: it is one grammatical",
  "  sentence, it asks exactly what its answer answers, and it does not contain its answer.",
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
  if (input.currentPlan === undefined && input.writeNow) {
    lines.push(
      "The host asked for the pack now: write the plan this turn, with your best defaults",
      "for anything still open, and ask nothing more.",
    );
  } else if (input.currentPlan === undefined && enoughAsked) {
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
    ...conversationRules(input),
    "",
    ...briefRules(input.locale),
    "",
    ...planRules(input),
    "",
    ...(input.currentPlan === undefined ? [] : ["The host's current plan:", input.currentPlan, ""]),
    "Conversation so far:",
    ...transcriptOf(input.messages),
    ...nudges(input),
  ].join("\n");
