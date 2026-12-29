import { describe, expect, it } from "vitest";
import { PackInterviewReply } from "@partyround/protocol-library";
import { awaitsReply, heard, initialInterview, revised, said, turnOf } from "./pack-interview";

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
      PackInterviewReply.cases.Reply.make({ message: "Who plays?", choices: ["Kids"] }),
    );
    expect(asked.choices).toEqual(["Kids"]);
    const answered = said(asked, " Kids ");
    expect(answered.choices).toEqual([]);
    expect(awaitsReply(answered)).toBe(true);
    const planned = heard(
      answered,
      PackInterviewReply.cases.Plan.make({ message: "Here it is.", choices: [], plan }),
    );
    expect(planned.plan).toEqual(plan);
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
      PackInterviewReply.cases.Reply.make({ message: "Robin is a sidekick.", choices: [] }),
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
});
