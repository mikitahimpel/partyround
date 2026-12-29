import type { ImageRef } from "@partyround/schema";

// The quiz editor edits questions in their JSON shape; these helpers keep a question coherent
// when its type or options change.

export interface EditableOption {
  id: string;
  label: string;
  image?: ImageRef;
}

export interface EditableQuestion {
  id: string;
  question: string;
  controlType: "single-select" | "multi-select" | "text-input";
  options: Array<EditableOption>;
  correctAnswers: Array<string>;
  difficulty: "easy" | "medium" | "hard" | "mixed";
  category?: string;
  round?: number;
  points?: number;
  explanation?: string;
  image?: ImageRef;
}

export const MAX_OPTIONS = 8;
const OPTION_IDS = "abcdefghijklmnopqrstuvwxyz";

export const nextOptionId = (options: ReadonlyArray<EditableOption>) => {
  const taken = new Set(options.map((option) => option.id));
  return [...OPTION_IDS].find((id) => !taken.has(id)) ?? `o${options.length + 1}`;
};

const blankOptions = (): Array<EditableOption> => [
  { id: "a", label: "" },
  { id: "b", label: "" },
];

export const changeType = (
  question: EditableQuestion,
  controlType: EditableQuestion["controlType"],
): EditableQuestion => {
  if (controlType === "text-input")
    return { ...question, controlType, options: [], correctAnswers: [] };
  const options = question.options.length > 0 ? question.options : blankOptions();
  const optionIds = options.map((option) => option.id);
  const kept = question.correctAnswers.filter((answer) => optionIds.includes(answer));
  const correctAnswers = controlType === "single-select" ? kept.slice(0, 1) : kept;
  return {
    ...question,
    controlType,
    options,
    correctAnswers: correctAnswers.length > 0 ? correctAnswers : [optionIds[0] ?? "a"],
  };
};

export const toggleCorrect = (question: EditableQuestion, optionId: string): Array<string> => {
  if (question.controlType === "single-select") return [optionId];
  return question.correctAnswers.includes(optionId)
    ? question.correctAnswers.filter((answer) => answer !== optionId)
    : [...question.correctAnswers, optionId];
};

export const removeOption = (question: EditableQuestion, optionId: string): EditableQuestion => ({
  ...question,
  options: question.options.filter((option) => option.id !== optionId),
  correctAnswers: question.correctAnswers.filter((answer) => answer !== optionId),
});

// Typed answers are written as one comma-separated line.
export const parseAnswers = (line: string) =>
  line
    .split(",")
    .map((answer) => answer.trim())
    .filter((answer) => answer.length > 0);

// Bulk word lists accept one word per line or comma-separated.
export const parseWords = (text: string) =>
  text
    .split(/[\n,]/)
    .map((word) => word.trim())
    .filter((word) => word.length > 0);
