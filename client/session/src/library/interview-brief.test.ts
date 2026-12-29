import { describe, expect, it } from "vitest";
import { BriefEntry, type InterviewBrief } from "@partyround/protocol-library";
import { briefView } from "./interview-brief";
import { initialInterview, said, type InterviewState } from "./pack-interview";

const { Decided, Assumed, Open } = BriefEntry.cases;

const brief: InterviewBrief = {
  entries: [
    Decided.make({ topic: "players", value: "Close friends, adults" }),
    Decided.make({ topic: "theme", value: "Films and series" }),
    Decided.make({ topic: "language", value: "English" }),
    Open.make({ topic: "difficulty" }),
    Assumed.make({ topic: "length", value: "12 questions" }),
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

  it("marks what is decided, what is asked now and what is assumed", () => {
    const view = briefView(talking);
    expect(view.rows).toEqual([
      { _tag: "Decided", topic: "players", value: "Close friends, adults" },
      { _tag: "Decided", topic: "theme", value: "Films and series" },
      { _tag: "Decided", topic: "language", value: "English" },
      { _tag: "Asking", topic: "difficulty" },
      { _tag: "Assumed", topic: "length", value: "12 questions" },
    ]);
    expect(view.answered).toBe(3);
    expect(view.settled).toEqual([
      "Close friends, adults",
      "Films and series",
      "English",
      "12 questions",
    ]);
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
