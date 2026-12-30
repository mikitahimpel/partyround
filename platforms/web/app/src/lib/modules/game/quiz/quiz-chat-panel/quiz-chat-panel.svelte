<script lang="ts">
  import { Exit } from "effect";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { quizChatAtom } from "@partyround/client-session";
  import { tick } from "svelte";
  import { Composer } from "@partyround/ui/composer";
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
  const empty = $derived(transcript.length === 0);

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



  function pickExample(text: string) {
    draft = text;
    send(text);
  }
</script>

<section class="chat" aria-label={m.game_quiz_chat_tab_chat()}>
  <div class={["chat__transcript", empty && "is-empty"]} bind:this={scrollEl} aria-live="polite">
    {#if empty}
      <ChatEmpty {examples} disabled={chat.isRunning} onPick={pickExample} />
    {:else}
      <ChatTranscript turns={transcript} isThinking={chat.isRunning} />
    {/if}
  </div>

  <Composer
    bind:value={draft}
    placeholder={m.game_quiz_chat_input_placeholder()}
    sendLabel={m.game_quiz_chat_send()}
    busy={chat.isRunning}
    onSend={send}
  />
</section>

<style>
  .chat {
    display: flex;
    flex-direction: column;
    gap: var(--card-gap);
    min-height: 0;
    height: 100%;
  }

  /* A conversation gets room to scroll; before the first message the invitation takes only its
     own height, so no gap opens between it and the field. */
  .chat__transcript {
    flex: 1 1 auto;
    min-height: 12rem;
    max-height: 28rem;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .chat__transcript.is-empty {
    flex: 0 0 auto;
    min-height: 0;
  }
</style>
