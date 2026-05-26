<script lang="ts">
  import { createMutation } from "@tanstack/svelte-query";
  import { tick } from "svelte";
  import { Button } from "$lib/ui/components/button";
  import { getApiClient } from "$lib/core";
  import type { QuizConfig, QuizQuestion } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type ChatRole = "user" | "assistant";
  type ChatTurn = { role: ChatRole; content: string };

  type ChatResponse = {
    reply: string;
    questions?: ReadonlyArray<QuizQuestion>;
  };

  type Props = {
    roomCode: string;
    config?: QuizConfig;
    currentQuestions?: ReadonlyArray<QuizQuestion> | null;
    onQuestions?: (questions: ReadonlyArray<QuizQuestion>) => void;
  };

  let { roomCode, config, currentQuestions, onQuestions }: Props = $props();

  const apiClient = getApiClient();

  let transcript = $state<ChatTurn[]>([]);
  let draft = $state("");
  let scrollEl = $state<HTMLDivElement | null>(null);

  const examples = [m.game_quiz_chat_example_one(), m.game_quiz_chat_example_two()];

  const mutation = createMutation(() => ({
    mutationFn: async (turns: ChatTurn[]) => {
      return apiClient.post<ChatResponse>(`/rooms/${roomCode}/quiz-chat`, {
        messages: turns,
        config,
        currentQuestions: currentQuestions ?? undefined,
      });
    },
    onSuccess: (data) => {
      const replyText = data.questions && data.questions.length > 0
        ? `${data.reply} ${m.game_quiz_chat_questions_updated()}`.trim()
        : data.reply;
      transcript = [...transcript, { role: "assistant", content: replyText }];
      if (data.questions && data.questions.length > 0) {
        onQuestions?.(data.questions);
      }
      scrollToEnd();
    },
    onError: () => {
      transcript = [
        ...transcript,
        { role: "assistant", content: m.game_quiz_chat_error() },
      ];
      scrollToEnd();
    },
  }));

  async function scrollToEnd() {
    await tick();
    if (scrollEl) {
      scrollEl.scrollTop = scrollEl.scrollHeight;
    }
  }

  function send(content: string) {
    const trimmed = content.trim();
    if (!trimmed || mutation.isPending) return;
    const next: ChatTurn[] = [...transcript, { role: "user", content: trimmed }];
    transcript = next;
    draft = "";
    scrollToEnd();
    mutation.mutate(next);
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
      <div class="chat__empty">
        <span class="chat__kicker">
          <i></i>
          {m.game_quiz_chat_kicker()}
        </span>
        <p class="chat__invite">{m.game_quiz_chat_empty_invite()}</p>
        <div class="chat__examples">
          {#each examples as example (example)}
            <button
              type="button"
              class="chat__example"
              onclick={() => pickExample(example)}
              disabled={mutation.isPending}
            >
              {example}
            </button>
          {/each}
        </div>
      </div>
    {:else}
      <ol class="chat__turns">
        {#each transcript as turn, i (i)}
          <li class="chat__turn chat__turn--{turn.role}">
            <div class="chat__bubble chat__bubble--{turn.role}">
              {turn.content}
            </div>
          </li>
        {/each}
        {#if mutation.isPending}
          <li class="chat__turn chat__turn--assistant">
            <div class="chat__bubble chat__bubble--assistant chat__bubble--typing" aria-live="polite">
              <span class="chat__dot"></span>
              <span class="chat__dot"></span>
              <span class="chat__dot"></span>
              <span class="chat__typing-label">{m.game_quiz_chat_thinking()}</span>
            </div>
          </li>
        {/if}
      </ol>
    {/if}
  </div>

  <form class="chat__compose" onsubmit={handleSubmit}>
    <textarea
      class="chat__input"
      bind:value={draft}
      onkeydown={handleKeydown}
      placeholder={m.game_quiz_chat_input_placeholder()}
      rows="2"
      disabled={mutation.isPending}
      aria-label={m.game_quiz_chat_input_placeholder()}
    ></textarea>
    <Button
      type="submit"
      disabled={mutation.isPending || draft.trim().length === 0}
      class="chat__send"
    >
      {mutation.isPending ? m.game_quiz_chat_send_loading() : m.game_quiz_chat_send()}
    </Button>
  </form>
</section>

<style>
  .chat {
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
  }

  .chat__transcript {
    flex: 1 1 auto;
    min-height: 16rem;
    max-height: 28rem;
    padding: 0.75rem 0.25rem 0.5rem;
    overflow-y: auto;
    scroll-behavior: smooth;
  }

  /* Empty state — invitation, never void */
  .chat__empty {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    padding: 1.25rem 0.5rem 0.75rem;
  }

  .chat__kicker {
    display: inline-flex;
    align-self: flex-start;
    align-items: center;
    gap: 0.55rem;
    padding: 0.3rem 0.6rem 0.3rem 0.55rem;
    color: rgba(16, 16, 20, 0.78);
    font-size: 0.7rem;
    font-weight: 780;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    background: rgba(16, 16, 20, 0.045);
    border: 1px solid rgba(16, 16, 20, 0.09);
    border-radius: 999px;
  }

  .chat__kicker i {
    width: 0.42rem;
    height: 0.42rem;
    background: #f5d75c;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(245, 215, 92, 0.22);
  }

  .chat__invite {
    margin: 0;
    max-width: 32ch;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.25rem, 3.2vw, 1.55rem);
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: -0.005em;
  }

  .chat__examples {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-top: 0.25rem;
  }

  .chat__example {
    padding: 0.42rem 0.7rem;
    color: rgba(16, 16, 20, 0.74);
    font-size: 0.82rem;
    font-weight: 600;
    background: rgba(255, 255, 255, 0.55);
    border: 1px dashed rgba(16, 16, 20, 0.18);
    border-radius: 999px;
    cursor: pointer;
    transition:
      color var(--duration-fast) var(--ease-out),
      background var(--duration-fast) var(--ease-out),
      border-color var(--duration-fast) var(--ease-out);
  }

  .chat__example:hover:not(:disabled) {
    color: #101014;
    background: rgba(255, 255, 255, 0.92);
    border-color: rgba(16, 16, 20, 0.34);
  }

  .chat__example:disabled {
    cursor: default;
    opacity: 0.6;
  }

  /* Transcript */
  .chat__turns {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .chat__turn {
    display: flex;
  }

  .chat__turn--user {
    justify-content: flex-end;
  }

  .chat__turn--assistant {
    justify-content: flex-start;
  }

  .chat__bubble {
    max-width: min(82%, 30rem);
    padding: 0.6rem 0.85rem;
    font-size: 0.93rem;
    line-height: 1.45;
    border-radius: 1rem;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    animation: chat-rise var(--duration-slow) var(--ease-out);
  }

  .chat__bubble--user {
    color: #101014;
    background: #f5d75c;
    border-bottom-right-radius: 0.3rem;
    box-shadow: 0 6px 18px rgba(245, 215, 92, 0.28);
  }

  .chat__bubble--assistant {
    color: #101014;
    background: rgba(255, 255, 255, 0.86);
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-bottom-left-radius: 0.3rem;
    box-shadow: 0 2px 6px rgba(16, 16, 20, 0.04);
  }

  .chat__bubble--typing {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }

  .chat__dot {
    width: 0.36rem;
    height: 0.36rem;
    background: rgba(16, 16, 20, 0.42);
    border-radius: 999px;
    animation: chat-dot 1.1s ease-in-out infinite;
  }

  .chat__dot:nth-child(2) {
    animation-delay: 0.15s;
  }

  .chat__dot:nth-child(3) {
    animation-delay: 0.3s;
  }

  .chat__typing-label {
    margin-left: 0.35rem;
    color: rgba(16, 16, 20, 0.55);
    font-size: 0.82rem;
    font-weight: 600;
  }

  @keyframes chat-rise {
    from {
      transform: translateY(4px);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }

  @keyframes chat-dot {
    0%, 80%, 100% {
      transform: translateY(0);
      opacity: 0.4;
    }
    40% {
      transform: translateY(-2px);
      opacity: 1;
    }
  }

  /* Compose */
  .chat__compose {
    display: flex;
    align-items: flex-end;
    gap: 0.55rem;
    padding-top: 0.65rem;
    margin-top: 0.6rem;
    border-top: 1px solid rgba(16, 16, 20, 0.08);
  }

  .chat__input {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 2.85rem;
    max-height: 9rem;
    padding: 0.6rem 0.8rem;
    color: #101014;
    font-size: 0.93rem;
    line-height: 1.45;
    resize: none;
    background: rgba(255, 255, 255, 0.78);
    border: 1px solid rgba(16, 16, 20, 0.12);
    border-radius: 0.85rem;
    outline: none;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.72);
    transition:
      border-color var(--duration-fast) var(--ease-out),
      box-shadow var(--duration-fast) var(--ease-out);
  }

  .chat__input::placeholder {
    color: rgba(16, 16, 20, 0.42);
  }

  .chat__input:focus-visible {
    border-color: rgba(16, 16, 20, 0.28);
    box-shadow: 0 0 0 3px rgba(16, 16, 20, 0.08);
  }

  .chat__input:disabled {
    opacity: 0.75;
  }

  :global(.chat__send) {
    flex-shrink: 0;
    height: 2.85rem;
  }

  @media (prefers-reduced-motion: reduce) {
    .chat__bubble,
    .chat__dot {
      animation: none;
    }
  }
</style>
