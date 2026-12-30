import { describe, expect, it } from "vitest";
import {
  BriefEntry,
  briefTopicsFor,
  BriefValue,
  type InterviewBrief,
} from "@partyround/protocol-library";
import { briefView } from "./interview-brief";
import { initialInterview, said, type InterviewState } from "./pack-interview";

const { Decided, Assumed, Open } = BriefEntry.cases;
const { Words, Language, Size } = BriefValue.cases;

const players = Words.make({ text: "Close friends, adults" });
const theme = Words.make({ text: "Films and series" });
const english = Language.make({ language: "en" });
const twelve = Size.make({ count: 12 });

const brief: InterviewBrief = {
  entries: [
    Decided.make({ topic: "players", value: players }),
    Decided.make({ topic: "theme", value: theme }),
    Decided.make({ topic: "language", value: english }),
    Open.make({ topic: "difficulty" }),
    Assumed.make({ topic: "length", value: twelve }),
  ],
  asking: "difficulty",
  readyToWrite: false,
};

const talking: InterviewState = { ...said(initialInterview, "Close friends"), brief };

describe("briefView", () => {
  it("lists every topic as open before the assistant has said anything", () => {
    const view = briefView(initialInterview);
    expect(view.rows.map((row) => row._tag)).toEqual(["Open", "Open", "Open", "Open", "Open"]);
    expect(view).toMatchObject({ answered: 0, total: 5, settled: [], canWriteNow: false });
  });

  it("asks a game of one fixed size nothing about its length", () => {
    const board = briefView(initialInterview, briefTopicsFor("board"));
    expect(board.rows.map((row) => row.topic)).not.toContain("length");
    expect(board.total).toBe(4);
    expect(briefView(initialInterview, briefTopicsFor("quiz")).total).toBe(5);
  });

  it("marks what is decided, what is asked now and what is assumed", () => {
    const view = briefView(talking);
    expect(view.rows).toEqual([
      { _tag: "Decided", topic: "players", value: players },
      { _tag: "Decided", topic: "theme", value: theme },
      { _tag: "Decided", topic: "language", value: english },
      { _tag: "Asking", topic: "difficulty" },
      { _tag: "Assumed", topic: "length", value: twelve },
    ]);
    expect(view.answered).toBe(3);
    expect(view.settled).toEqual([players, theme, english, twelve]);
  });

  it("offers to write the pack early only once the host spoke and no plan exists", () => {
    expect(briefView(talking).canWriteNow).toBe(true);
    const plan = {
      gameId: "who-am-i",
      title: "Heroes",
      language: "en",
      content: { roles: [{ name: "Batman" }, { name: "Robin" }] },
    } as const;
    expect(briefView({ ...talking, plan }).canWriteNow).toBe(false);
  });
});
