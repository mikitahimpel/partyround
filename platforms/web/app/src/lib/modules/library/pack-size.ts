import * as m from "$lib/paraglide/messages";

// Each game names its items in its content summary; these are the units the games use today.
const SIZE_LABELS: Record<string, (inputs: { count: number }) => string> = {
  questions: m.pack_size_questions,
  roles: m.pack_size_roles,
  words: m.pack_size_words,
};

/** "12 questions", with the plural the locale needs; an unknown unit reads as the game wrote it. */
export const packSizeLabel = (count: number, unit: string): string =>
  SIZE_LABELS[unit]?.({ count }) ?? m.library_item_count({ count, unit });
