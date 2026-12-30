import type { SchemaIssue } from "effect";
import * as m from "$lib/paraglide/messages";

export type IssuePath = ReadonlyArray<string | number>;

export interface FieldIssue {
  readonly path: IssuePath;
  readonly message: string;
}

const LENGTH_CHECKS = {
  min: "effect/schema/isMinLength",
  max: "effect/schema/isMaxLength",
  between: "effect/schema/isBetweenLength",
} as const;

type Bounds = { readonly minimum?: number; readonly maximum?: number };
type Noun = (inputs: { count: number }) => string;

// What a list in a pack holds, named by the key the list sits under; plural per locale.
const LIST_NOUNS: Record<string, Noun> = {
  candidates: m.library_noun_candidate,
  clues: m.library_noun_clue,
  roles: m.library_noun_role,
  questions: m.library_noun_question,
  options: m.library_noun_option,
  correctAnswers: m.library_noun_answer,
  pictures: m.library_noun_picture,
  themes: m.library_noun_theme,
  rounds: m.library_noun_round,
};

const nounFor = (path: IssuePath, count: number) => {
  const key = path.at(-1);
  const noun = (typeof key === "string" ? LIST_NOUNS[key] : undefined) ?? m.library_noun_item;
  return noun({ count });
};

const valueAt = (root: unknown, path: IssuePath): unknown =>
  path.reduce<unknown>(
    (value, key) =>
      typeof value === "object" && value !== null
        ? (value as Record<string | number, unknown>)[key]
        : undefined,
    root,
  );

const boundsOf = (filter: SchemaIssue.Filter): Bounds | undefined => {
  const representation = filter.filter.annotations?.representation;
  const payload = (representation?.payload ?? {}) as Record<string, number | undefined>;
  if (representation?.id === LENGTH_CHECKS.min) return { minimum: payload.minLength };
  if (representation?.id === LENGTH_CHECKS.max) return { maximum: payload.maxLength };
  if (representation?.id === LENGTH_CHECKS.between) {
    return { minimum: payload.minimum, maximum: payload.maximum };
  }
  return undefined;
};

const listMessage = (path: IssuePath, list: ReadonlyArray<unknown>, bounds: Bounds) => {
  const { minimum, maximum } = bounds;
  if (minimum !== undefined && list.length < minimum) {
    const count = minimum - list.length;
    return m.library_issue_add_more({ count, noun: nounFor(path, count), minimum });
  }
  if (maximum !== undefined && list.length > maximum) {
    const count = list.length - maximum;
    return m.library_issue_remove_some({ count, noun: nounFor(path, count), maximum });
  }
  return m.library_issue_invalid();
};

const textMessage = (text: string, bounds: Bounds) => {
  if (text.trim().length === 0) return m.library_issue_fill_in();
  if (bounds.maximum !== undefined && text.length > bounds.maximum) {
    return m.library_issue_too_long({ maximum: bounds.maximum, count: text.length });
  }
  return m.library_issue_invalid();
};

const lengthMessage = (value: unknown, path: IssuePath, bounds: Bounds) => {
  if (Array.isArray(value)) return listMessage(path, value, bounds);
  if (typeof value === "string") return textMessage(value, bounds);
  return m.library_issue_invalid();
};

// Games write their own checks in plain words ("Option ids must differ"); those pass through.
const annotatedMessage = (annotations: { readonly message?: unknown } | undefined) =>
  typeof annotations?.message === "string" ? annotations.message : undefined;

const keyOf = (key: PropertyKey) => (typeof key === "symbol" ? String(key) : key);

const collect = (
  issue: SchemaIssue.Issue,
  input: unknown,
  path: IssuePath,
): ReadonlyArray<FieldIssue> => {
  const at = (message: string): ReadonlyArray<FieldIssue> => [{ path, message }];
  switch (issue._tag) {
    case "Pointer":
      return collect(issue.issue, input, [...path, ...issue.path.map(keyOf)]);
    case "Composite":
      return issue.issues.flatMap((inner) => collect(inner, input, path));
    case "AnyOf":
      return issue.issues.length === 0
        ? at(m.library_issue_choose())
        : issue.issues.flatMap((inner) => collect(inner, input, path));
    case "Filter": {
      const bounds = boundsOf(issue);
      if (bounds !== undefined) return at(lengthMessage(valueAt(input, path), path, bounds));
      const message = annotatedMessage(issue.filter.annotations);
      return message === undefined ? collect(issue.issue, input, path) : at(message);
    }
    case "Encoding":
      return collect(issue.issue, input, path);
    case "MissingKey":
      return at(m.library_issue_fill_in());
    case "InvalidValue":
      return at(annotatedMessage(issue.annotations) ?? m.library_issue_invalid());
    case "InvalidType":
      return at(
        valueAt(input, path) === undefined ? m.library_issue_fill_in() : m.library_issue_invalid(),
      );
    default:
      return at(m.library_issue_invalid());
  }
};

const isRepeat = (issue: FieldIssue, index: number, all: ReadonlyArray<FieldIssue>) =>
  all.findIndex(
    (other) => other.message === issue.message && other.path.join("/") === issue.path.join("/"),
  ) !== index;

/**
 * Every problem in a pack, each at its field and in the author's words: "Add 5 more candidates
 * (6 needed)" rather than the schema's "Expected a value with a length between 6 and 80".
 * `input` is the value that was decoded; `prefix` is where it sits in the draft.
 */
export const humanIssues = (
  issue: SchemaIssue.Issue,
  input: unknown,
  prefix: IssuePath = [],
): ReadonlyArray<FieldIssue> =>
  collect(issue, input, [])
    .map((found) => ({ ...found, path: [...prefix, ...found.path] }))
    .filter((found, index, all) => !isRepeat(found, index, all));

type Label = () => string;

const SEGMENT_LABELS: Record<string, Label> = {
  title: m.library_field_title,
  question: m.library_field_question_text,
  name: m.library_field_name,
  label: m.library_field_label,
  hint: m.library_field_hint,
  theme: m.library_field_theme,
  explanation: m.library_field_explanation,
  image: m.library_field_picture,
  answer: m.library_field_answer,
  final: m.library_field_final,
  special: m.library_field_special,
};

// A list's label goes with an item's number ("Question 3"); a list as a whole is named by the
// message itself ("Add 5 more candidates").
const ITEM_LABELS: Record<string, Label> = {
  questions: m.library_field_question,
  roles: m.library_field_role,
  options: m.library_field_option,
  correctAnswers: m.library_field_correct_answer,
  candidates: m.library_field_candidate,
  clues: m.library_field_clue,
  pictures: m.library_field_picture,
  rounds: m.library_field_round,
  themes: m.library_field_theme,
};

// Wrappers every pack has; naming them would only add noise.
const SILENT_SEGMENTS = new Set(["content", "deck", "set"]);

const labelAt = (path: IssuePath, index: number): string | undefined => {
  const segment = path[index];
  if (typeof segment === "number") return undefined;
  if (segment === undefined || SILENT_SEGMENTS.has(segment)) return undefined;
  const next = path[index + 1];
  if (segment in ITEM_LABELS) {
    return typeof next === "number" ? `${ITEM_LABELS[segment]?.()} ${next + 1}` : undefined;
  }
  if (segment === "title" && path[index - 1] === "deck") return m.library_field_deck_title();
  return SEGMENT_LABELS[segment]?.() ?? undefined;
};

// ["content", "questions", 2, "options"] reads "Question 3"; the message says what to add.
export const describePath = (path: IssuePath) =>
  path
    .map((_, index) => labelAt(path, index))
    .filter((label): label is string => label !== undefined)
    .join(" · ");
