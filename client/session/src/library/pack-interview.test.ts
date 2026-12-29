import { describe, expect, it } from "vitest";
import { BriefEntry, BriefValue, PackInterviewReply } from "@partyround/protocol-library";
import { awaitsReply, heard, initialInterview, revised, said, turnOf } from "./pack-interview";

const brief = {
  entries: [
    BriefEntry.cases.Decided.make({
      topic: "players",
      value: BriefValue.cases.Words.make({ text: "Kids" }),
    }),
  ],
  readyToWrite: false,
};

const plan = {
  gameId: "who-am-i",
  title: "Heroes",
  language: "en",
  content: { roles: [{ name: "Batman" }, { name: "Robin" }] },
} as const;

describe("pack interview state", () => {
  it("records a question, the host's answer and then the plan", () => {
    const asked = heard(
      initialInterview,
      PackInterviewReply.cases.Reply.make({ message: "Who plays?", choices: ["Kids"], brief }),
    );
    expect(asked.choices).toEqual(["Kids"]);
    const answered = said(asked, " Kids ");
    expect(answered.choices).toEqual([]);
    expect(awaitsReply(answered)).toBe(true);
    const planned = heard(
      answered,
      PackInterviewReply.cases.Plan.make({ message: "Here it is.", choices: [], brief, plan }),
    );
    expect(planned.plan).toEqual(plan);
    expect(planned.brief).toEqual(brief);
    expect(planned.messages.map((message) => message.text)).toEqual([
      "Who plays?",
      "Kids",
      "Here it is.",
    ]);
    expect(awaitsReply(planned)).toBe(false);
  });

  it("keeps the plan when the assistant only answers a question", () => {
    const state = revised(initialInterview, plan);
    const next = heard(
      state,
      PackInterviewReply.cases.Reply.make({ message: "Robin is a sidekick.", choices: [], brief }),
    );
    expect(next.plan).toBe(plan);
  });

  it("sends the latest messages and the current plan", () => {
    const chatty = Array.from({ length: 45 }, (_, index) => `Message ${index}`).reduce(
      said,
      revised(initialInterview, plan),
    );
    const turn = turnOf(chatty, "who-am-i", "ru");
    expect(turn.messages).toHaveLength(40);
    expect(turn.messages[0]?.text).toBe("Message 5");
    expect(turn).toMatchObject({ gameId: "who-am-i", locale: "ru", plan });
    expect(turnOf(initialInterview, "quiz", "en")).toEqual({
      gameId: "quiz",
      locale: "en",
      messages: [],
    });
  });

  it("asks for the pack now only when the host pressed for it", () => {
    const state = said(initialInterview, "Write it now");
    expect(turnOf(state, "quiz", "en", true)).toMatchObject({ writeNow: true });
    expect(turnOf(state, "quiz", "en")).not.toHaveProperty("writeNow");
  });
});
