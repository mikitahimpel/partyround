import { Result, Schema } from "effect";
import { contentFor } from "@partyround/games";
import { type Locale } from "@partyround/protocol-http";
import { PackDraft, type Pack } from "@partyround/protocol-library";
import type { GameModeId } from "@partyround/schema";
import * as m from "$lib/paraglide/messages";
import { emptyBoardSet, slugOf } from "./editor/board-set";
import { humanIssues, type FieldIssue } from "./pack-issues";

export type { FieldIssue } from "./pack-issues";

const TITLE_MAX_LENGTH = 80;
const DEFAULT_DECK_ID = "my-deck";

// What the editor's form holds: the game's content in its JSON shape, edited in place.
export interface EditorDraft {
  gameId: GameModeId;
  title: string;
  language: Locale;
  content: Record<string, unknown>;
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
  if (gameId === "board") return { set: emptyBoardSet(language) };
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

// An author fixes everything in one pass, so the editor lists every problem, not the first.
const ALL_ERRORS = { errors: "all" } as const;

const titleIssues = (title: string): ReadonlyArray<FieldIssue> => {
  const trimmed = title.trim();
  if (trimmed.length === 0) return [{ path: ["title"], message: m.library_issue_title_missing() }];
  if (trimmed.length > TITLE_MAX_LENGTH) {
    const message = m.library_issue_too_long({ maximum: TITLE_MAX_LENGTH, count: trimmed.length });
    return [{ path: ["title"], message }];
  }
  return [];
};

// A board's set repeats the pack's title and language, and its id follows the title, so the author
// writes them once on the pack.
const framedContent = (draft: EditorDraft): Record<string, unknown> => {
  if (draft.gameId !== "board" || typeof draft.content.set !== "object") return draft.content;
  const title = draft.title.trim();
  const set = { ...draft.content.set, title, id: slugOf(title), locale: draft.language };
  return { ...draft.content, set };
};

// Checks the form with the game's own `PackContent`, so the editor shows the same field-level
// reasons the server would answer with.
export const checkDraft = (
  editing: EditorDraft,
): Result.Result<PackDraft, ReadonlyArray<FieldIssue>> => {
  const draft = { ...editing, content: framedContent(editing) };
  const content = Schema.decodeUnknownResult(
    contentFor(draft.gameId).content,
    ALL_ERRORS,
  )(draft.content);
  const problems = [
    ...titleIssues(draft.title),
    ...(Result.isFailure(content)
      ? humanIssues(content.failure.issue, draft.content, ["content"])
      : []),
  ];
  if (problems.length > 0) return Result.fail(problems);
  const candidate = { ...draft, title: draft.title.trim() };
  return Schema.decodeUnknownResult(PackDraft)(candidate).pipe(
    Result.mapError((error) => humanIssues(error.issue, candidate)),
  );
};

export const exportFile = (draft: PackDraft) => JSON.stringify(draft, null, 2);

export const importFile = (text: string): Result.Result<EditorDraft, ReadonlyArray<FieldIssue>> => {
  const parsed = Result.try(() => JSON.parse(text) as unknown);
  if (Result.isFailure(parsed)) {
    return Result.fail([{ path: [], message: m.library_issue_not_json() }]);
  }
  return Schema.decodeUnknownResult(PackDraft)(parsed.success).pipe(
    Result.map((draft) => ({ ...draft, content: JSON.parse(JSON.stringify(draft.content)) })),
    Result.mapError((error) => humanIssues(error.issue, parsed.success)),
  );
};

export const summaryOf = (pack: Pack) => contentFor(pack.gameId).summarize(pack.content);
