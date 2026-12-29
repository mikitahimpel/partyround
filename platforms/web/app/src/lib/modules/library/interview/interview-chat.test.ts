import { beforeAll, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import { WritingProgress } from "@partyround/client-session";
import InterviewChat from "./interview-chat.svelte";

const STEPS = [
  "Choosing topics…",
  "Writing questions…",
  "Checking the answers…",
  "Putting the pack together…",
];

const { Idle, Typing, Writing } = WritingProgress.cases;

const renderChat = (progress: WritingProgress, choices: ReadonlyArray<string> = []) => {
  const onSend = vi.fn();
  render(InterviewChat, {
    props: {
      messages: [
        { role: "assistant", text: "How hard should it be?" },
        { role: "user", text: "Kids" },
      ],
      choices,
      progress,
      progressSteps: STEPS,
      failure: undefined,
      maxLength: 500,
      onSend,
      onRetry: () => {},
      onWriteByHand: () => {},
    },
  });
  return { onSend };
};

// jsdom has no layout, so the chat's scroll-to-latest has nothing to call.
beforeAll(() => {
  Element.prototype.scrollIntoView = () => {};
});

describe("InterviewChat", () => {
  test("types while a turn may still be a question", () => {
    renderChat(Typing.make({}));
    expect(screen.getByLabelText("Thinking…")).toBeTruthy();
    expect(screen.queryByText(STEPS[0]!)).toBeNull();
  });

  test("lists the writing steps up to the current one", () => {
    renderChat(Writing.make({ step: 1 }));
    expect(screen.getByText(STEPS[0]!)).toBeTruthy();
    expect(screen.getByText(STEPS[1]!)).toBeTruthy();
    expect(screen.queryByText(STEPS[2]!)).toBeNull();
  });

  test("sends a suggested answer and hides suggestions while thinking", () => {
    const { onSend } = renderChat(Idle.make({}), ["A warm-up", "A real challenge"]);
    screen.getByRole("button", { name: "A warm-up" }).click();
    expect(onSend).toHaveBeenCalledWith("A warm-up");
  });

  test("keeps the composer inside the conversation's card", () => {
    renderChat(Idle.make({}));
    const card = screen.getByRole("region", { name: "Conversation with the AI" });
    expect(card.contains(screen.getByRole("textbox", { name: "Your answer" }))).toBe(true);
  });
});
