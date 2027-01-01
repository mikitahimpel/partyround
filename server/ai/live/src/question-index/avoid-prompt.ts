import type { AvoidList, QuestionRepeat } from "@partyround/server-ai-contract";

const SEPARATOR = "; ";

/** The prompt lines that keep a generator off what the group has met; none when it met nothing. */
export const avoidLines = (avoid: AvoidList): ReadonlyArray<string> => {
  const lines: Array<string> = [];
  if (avoid.answers.length > 0) {
    lines.push(
      "",
      "This group has already played or saved questions with these answers. No new question",
      `may have any of them as its answer: ${avoid.answers.join(SEPARATOR)}`,
    );
  }
  if (avoid.themes.length > 0) {
    lines.push(
      "Themes the group has already played (a theme may come back, its questions may not): " +
        avoid.themes.join(SEPARATOR),
    );
  }
  return lines;
};

/** The feedback that sends a plan back with only its repeated questions to replace. */
export const repeatFeedback = (
  repeats: ReadonlyArray<QuestionRepeat>,
  questionAt: (index: number) => string,
): string =>
  [
    "These questions repeat ones this group has already played or keeps in its library.",
    "Replace ONLY them with new questions on the same theme, in the same place and of the same",
    "difficulty, with answers not used before; keep every other question exactly as it is:",
    ...repeats.map((repeat) => `- "${questionAt(repeat.index)}" (repeats "${repeat.repeats}")`),
  ].join("\n");
