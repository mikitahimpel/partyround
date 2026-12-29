<script lang="ts">
  import { Exit } from "effect";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { quizChatAtom } from "@partyround/client-session";
  import { tick } from "svelte";
  import { Button } from "@partyround/ui/button";
  import type { QuizConfig, QuizQuestion } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import ChatEmpty from "./chat-empty.svelte";
  import ChatTranscript from "./chat-transcript.svelte";

  type ChatRole = "user" | "assistant";
  type ChatTurn = { role: ChatRole; content: string };

  type Props = {
    roomCode: string;
    config?: QuizConfig;
    currentQuestions?: ReadonlyArray<QuizQuestion> | null;
    onQuestions?: (questions: ReadonlyArray<QuizQuestion>) => void;
  };

  let { roomCode, config, currentQuestions, onQuestions }: Props = $props();

  let transcript = $state<ChatTurn[]>([]);
  let draft = $state("");
  let scrollEl = $state<HTMLDivElement | null>(null);

  const examples = [m.game_quiz_chat_example_one(), m.game_quiz_chat_example_two()];

  const chat = useAtomAction(quizChatAtom);

  async function ask(turns: ChatTurn[]) {
    const exit = await chat.trigger({
      params: { code: roomCode },
      payload: { messages: turns, config, currentQuestions: currentQuestions ?? undefined },
    });
    if (Exit.isFailure(exit)) {
      transcript = [...transcript, { role: "assistant", content: m.game_quiz_chat_error() }];
      scrollToEnd();
      return;
    }
    const { reply, questions } = exit.value;
    const updated = questions !== undefined && questions.length > 0;
    const replyText = updated ? `${reply} ${m.game_quiz_chat_questions_updated()}`.trim() : reply;
    transcript = [...transcript, { role: "assistant", content: replyText }];
    if (updated) onQuestions?.(questions);
    scrollToEnd();
  }

  async function scrollToEnd() {
    await tick();
    if (scrollEl) {
      scrollEl.scrollTop = scrollEl.scrollHeight;
    }
  }

  function send(content: string) {
    const trimmed = content.trim();
    if (!trimmed || chat.isRunning) return;
    const next: ChatTurn[] = [...transcript, { role: "user", content: trimmed }];
    transcript = next;
    draft = "";
    scrollToEnd();
    void ask(next);
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    send(draft);
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send(draft);
    }
  }

  function pickExample(text: string) {
    draft = text;
    send(text);
  }
</script>

<section class="chat" aria-label={m.game_quiz_chat_kicker()}>
  <div class="chat__transcript" bind:this={scrollEl} aria-live="polite">
    {#if transcript.length === 0}
      <ChatEmpty {examples} disabled={chat.isRunning} onPick={pickExample} />
    {:else}
      <ChatTranscript turns={transcript} isThinking={chat.isRunning} />
    {/if}
  </div>

  <form class="chat__compose" onsubmit={handleSubmit}>
    <textarea
      class="chat__input"
      bind:value={draft}
      onkeydown={handleKeydown}
      placeholder={m.game_quiz_chat_input_placeholder()}
      rows="2"
      disabled={chat.isRunning}
      aria-label={m.game_quiz_chat_input_placeholder()}
    ></textarea>
    <Button
      type="submit"
      disabled={chat.isRunning || draft.trim().length === 0}
      class="chat__send"
    >
      {chat.isRunning ? m.game_quiz_chat_send_loading() : m.game_quiz_chat_send()}
    </Button>
  </form>
</section>

<style>
  .chat {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    min-height: 0;
    height: 100%;
  }

  .chat__transcript {
    flex: 1 1 auto;
    min-height: 12rem;
    max-height: 28rem;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .chat__compose {
    display: flex;
    align-items: flex-end;
    gap: var(--space-2);
    padding-top: var(--space-3);
    border-top: 1px solid var(--color-border);
  }

  .chat__input {
    flex: 1 1 auto;
    min-width: 0;
    min-height: var(--space-9);
    max-height: 9rem;
    padding: var(--space-2) var(--space-3);
    color: var(--color-foreground);
    font: inherit;
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
    resize: none;
    background: var(--color-fill);
    border: 1px solid var(--color-border);
    border-radius: var(--control-radius);
    outline: none;
    transition:
      border-color var(--duration-fast) ease,
      box-shadow var(--duration-fast) ease;
  }

  .chat__input::placeholder {
    color: var(--color-foreground-subtle);
  }

  @media (hover: hover) and (pointer: fine) {
    .chat__input:hover:not(:disabled) {
      border-color: var(--color-border-strong);
    }
  }

  .chat__input:focus-visible {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 3px var(--color-accent-soft);
  }

  .chat__input:disabled {
    opacity: 0.5;
  }

  .chat__compose :global(.chat__send) {
    flex-shrink: 0;
  }

  @media (pointer: coarse) {
    .chat__input {
      font-size: var(--text-body-lg);
    }
  }
</style>
