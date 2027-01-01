import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/svelte";
import { Buzzer, type Person } from "@partyround/game-board";
import HostlessQuestionPhase from "./hostless-question-phase.svelte";
import { hostlessActions, HostlessStage, type HostlessQuestion } from "./model";

const you: Person = { id: "bob", name: "Bob", isYou: true };
const cara: Person = { id: "cara", name: "Cara", isYou: false };
const IN_A_WHILE = Date.now() + 15_000;

const question = (stage: HostlessQuestion["stage"], answer: string | null = null) =>
  ({
    _tag: "HostlessQuestion",
    prompt: {
      theme: "Planets",
      value: 400,
      special: null,
      question: "The closest planet to the Sun",
      image: undefined,
    },
    stage,
    scores: [],
    role: "contestant",
    answer,
    attempts: [],
    buzzer: Buzzer.Off(),
    isCreator: false,
  }) satisfies HostlessQuestion;

const voting = (responder: Person, canVote: boolean) =>
  HostlessStage.Voting({
    responder,
    stake: 400,
    response: "Mercury",
    closesAt: IN_A_WHILE,
    voters: 3,
    tally: { accept: 1, reject: 0 },
    ownVote: null,
    canVote,
  });

describe("Board without a host, question phase", () => {
  test("the responder sends the typed answer, trimmed, from the docked bar", async () => {
    const onAction = vi.fn();
    const typing = HostlessStage.Typing({
      responder: you,
      stake: 400,
      solo: false,
      closesAt: IN_A_WHILE,
    });
    render(HostlessQuestionPhase, {
      props: { model: question(typing), isSending: false, onAction },
    });
    const send = screen.getByRole("button", { name: "Answer" }) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    await fireEvent.input(screen.getByRole("textbox"), { target: { value: "  Mercury " } });
    await fireEvent.click(send);
    expect(onAction).toHaveBeenCalledWith(hostlessActions.submitAnswer("Mercury"));
  });

  test("a voter sees the right answer and votes", async () => {
    const onAction = vi.fn();
    const model = question(voting(cara, true), "Mercury (planet)");
    render(HostlessQuestionPhase, { props: { model, isSending: false, onAction } });
    expect(screen.getByText("Mercury (planet)")).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "No" }));
    expect(onAction).toHaveBeenCalledWith(hostlessActions.vote(false));
  });

  test("the responder sees the count, not the right answer, and cannot vote", () => {
    const model = question(voting(you, false), "Mercury (planet)");
    render(HostlessQuestionPhase, { props: { model, isSending: false, onAction: vi.fn() } });
    expect(screen.queryByText("Mercury (planet)")).toBeNull();
    expect(screen.queryByRole("button", { name: "Yes" })).toBeNull();
    expect(screen.getByText("Votes: 1 of 3")).toBeTruthy();
  });

  test("the verdict says how it was reached", () => {
    const verdict = HostlessStage.Verdict({
      verdict: {
        player: cara,
        response: "Mercury",
        correct: true,
        points: 400,
        by: "vote",
        tally: { accept: 2, reject: 1 },
      },
      holdsUntil: IN_A_WHILE,
    });
    render(HostlessQuestionPhase, {
      props: { model: question(verdict, "Mercury"), isSending: false, onAction: vi.fn() },
    });
    expect(screen.getByText("Vote 2:1")).toBeTruthy();
  });
});
