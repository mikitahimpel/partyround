import { Result, Schema, SchemaIssue } from "effect";
import { contentFor } from "@partyround/games";
import { type Locale } from "@partyround/protocol-http";
import { PackDraft, type Pack } from "@partyround/protocol-library";
import type { GameModeId } from "@partyround/schema";

const TITLE_MAX_LENGTH = 80;
const DEFAULT_DECK_ID = "my-deck";

// What the editor's form holds: the game's content in its JSON shape, edited in place.
export interface EditorDraft {
  gameId: GameModeId;
  title: string;
  language: Locale;
  content: Record<string, unknown>;
}

export interface FieldIssue {
  readonly path: ReadonlyArray<string | number>;
  readonly message: string;
}

const blankQuestion = (index: number) => ({
  id: `q${index}`,
  question: "",
  controlType: "single-select",
  options: [
    { id: "a", label: "" },
    { id: "b", label: "" },
  ],
  correctAnswers: ["a"],
  difficulty: "easy",
});

export const newQuestion = blankQuestion;

export const emptyContent = (gameId: GameModeId, language: Locale): Record<string, unknown> => {
  if (gameId === "quiz") return { questions: [blankQuestion(1)] };
  if (gameId === "who-am-i") return { roles: [{ name: "" }, { name: "" }] };
  return {
    deck: { id: DEFAULT_DECK_ID, title: "", locale: language, candidates: [], clues: [] },
  };
};

export const emptyDraft = (gameId: GameModeId, language: Locale): EditorDraft => ({
  gameId,
  title: "",
  language,
  content: emptyContent(gameId, language),
});

// A JSON round trip gives the form its own mutable copy of a stored pack.
export const draftOf = (pack: Pack): EditorDraft => ({
  gameId: pack.gameId,
  title: pack.title,
  language: pack.language,
  content: JSON.parse(JSON.stringify(pack.content)),
});

const formatIssues = SchemaIssue.makeFormatterStandardSchemaV1();
// An author fixes everything in one pass, so the editor lists every problem, not the first.
const ALL_ERRORS = { errors: "all" } as const;

const issuesOf = (issue: SchemaIssue.Issue, prefix: ReadonlyArray<string | number>) =>
  formatIssues(issue).issues.map((entry): FieldIssue => ({
    path: [
      ...prefix,
      ...((entry.path ?? []).map((key) => (typeof key === "object" ? key.key : key)) as Array<
        string | number
      >),
    ],
    message: entry.message,
  }));

const titleIssues = (title: string): ReadonlyArray<FieldIssue> => {
  const trimmed = title.trim();
  if (trimmed.length === 0) return [{ path: ["title"], message: "Give the pack a title" }];
  if (trimmed.length > TITLE_MAX_LENGTH) {
    return [{ path: ["title"], message: `Keep the title under ${TITLE_MAX_LENGTH} characters` }];
  }
  return [];
};

// Checks the form with the game's own `PackContent`, so the editor shows the same field-level
// reasons the server would answer with.
export const checkDraft = (
  draft: EditorDraft,
): Result.Result<PackDraft, ReadonlyArray<FieldIssue>> => {
  const content = Schema.decodeUnknownResult(
    contentFor(draft.gameId).content,
    ALL_ERRORS,
  )(draft.content);
  const problems = [
    ...titleIssues(draft.title),
    ...(Result.isFailure(content) ? issuesOf(content.failure.issue, ["content"]) : []),
  ];
  if (problems.length > 0) return Result.fail(problems);
  return Schema.decodeUnknownResult(PackDraft)({ ...draft, title: draft.title.trim() }).pipe(
    Result.mapError((error) => issuesOf(error.issue, [])),
  );
};

const SEGMENT_LABELS: Record<string, string> = {
  title: "Title",
  content: "",
  questions: "Question",
  roles: "Role",
  options: "Option",
  correctAnswers: "Correct answer",
  candidates: "Candidate",
  clues: "Clue",
  deck: "Deck",
  question: "Question text",
  name: "Name",
  label: "Label",
};

// ["content", "questions", 2, "options"] reads "Question 3 · Option".
export const describePath = (path: ReadonlyArray<string | number>) =>
  path
    .reduce<Array<string>>((parts, segment) => {
      if (typeof segment === "number") {
        const last = parts.pop() ?? "Item";
        return [...parts, `${last} ${segment + 1}`];
      }
      const label = SEGMENT_LABELS[segment] ?? segment;
      return label === "" ? parts : [...parts, label];
    }, [])
    .join(" · ");

export const exportFile = (draft: PackDraft) => JSON.stringify(draft, null, 2);

export const importFile = (text: string): Result.Result<EditorDraft, ReadonlyArray<FieldIssue>> => {
  const parsed = Result.try(() => JSON.parse(text) as unknown);
  if (Result.isFailure(parsed)) return Result.fail([{ path: [], message: "The file is not JSON" }]);
  return Schema.decodeUnknownResult(PackDraft)(parsed.success).pipe(
    Result.map((draft) => ({ ...draft, content: JSON.parse(JSON.stringify(draft.content)) })),
    Result.mapError((error) => issuesOf(error.issue, [])),
  );
};

export const summaryOf = (pack: Pack) => contentFor(pack.gameId).summarize(pack.content);
