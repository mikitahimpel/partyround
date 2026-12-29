<script lang="ts">
  import { tick } from "svelte";
  import { ArrowUp, Check, RotateCcw } from "@lucide/svelte";
  import type { InterviewMessage } from "@partyround/protocol-library";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";
  import type { InterviewFailure } from "./interview-failure";

  type Props = {
    messages: ReadonlyArray<InterviewMessage>;
    choices: ReadonlyArray<string>;
    thinking: boolean;
    /** What a long turn is doing, shown one step at a time while the assistant writes a plan. */
    progressSteps: ReadonlyArray<string>;
    failure: InterviewFailure | undefined;
    maxLength: number;
    onSend: (text: string) => void;
    onRetry: () => void;
    onWriteByHand: () => void;
  };

  let {
    messages,
    choices,
    thinking,
    progressSteps,
    failure,
    maxLength,
    onSend,
    onRetry,
    onWriteByHand,
  }: Props = $props();

  let draft = $state("");
  let transcript: HTMLOListElement | undefined = $state();

  const canSend = $derived(!thinking && draft.trim().length > 0);

  // A question comes back in about three seconds; a turn still running after this is writing a
  // plan, which takes up to about twenty, so it starts telling what it does.
  const PROGRESS_DELAY_MS = 4000;
  // One step per stretch, holding on the last until the plan arrives.
  const PROGRESS_STEP_MS = 4000;
  const PROGRESS_TICK_MS = 500;

  let thinkingFor = $state(0);

  $effect(() => {
    if (!thinking) {
      thinkingFor = 0;
      return;
    }
    const startedAt = Date.now();
    const timer = setInterval(() => (thinkingFor = Date.now() - startedAt), PROGRESS_TICK_MS);
    return () => clearInterval(timer);
  });

  const currentStep = $derived(
    thinkingFor < PROGRESS_DELAY_MS
      ? -1
      : Math.min(
          Math.floor((thinkingFor - PROGRESS_DELAY_MS) / PROGRESS_STEP_MS),
          progressSteps.length - 1,
        ),
  );

  // Each new message or the typing dots scroll into view, as in any chat.
  $effect(() => {
    void messages.length;
    void thinking;
    void currentStep;
    void failure;
    void tick().then(() => transcript?.lastElementChild?.scrollIntoView({ block: "nearest" }));
  });

  function send(text: string) {
    if (thinking || text.trim().length === 0) return;
    onSend(text);
    draft = "";
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    send(draft);
  }

  function sendOnEnter(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    send(draft);
  }
</script>

<section class="chat" aria-label={m.library_interview_kicker()}>
  <ol class="chat__transcript" bind:this={transcript} aria-live="polite">
    {#each messages as message, index (index)}
      <li class="chat__turn chat__turn--{message.role}">
        <p class="chat__bubble">{message.text}</p>
      </li>
    {/each}
    {#if thinking}
      <li class="chat__turn chat__turn--assistant">
        {#if currentStep < 0}
          <p class="chat__bubble chat__bubble--typing" aria-label={m.library_interview_thinking()}>
            <span class="chat__dot"></span><span class="chat__dot"></span><span class="chat__dot"
            ></span>
          </p>
        {:else}
          <ol class="chat__bubble chat__progress" aria-label={m.library_interview_progress_label()}>
            {#each progressSteps.slice(0, currentStep + 1) as step, index (step)}
              <li class={["chat__step", index === currentStep && "is-current"]}>
                {#if index < currentStep}
                  <Check aria-hidden="true" />
                {:else}
                  <span class="chat__dot"></span>
                {/if}
                {step}
              </li>
            {/each}
          </ol>
        {/if}
      </li>
    {:else if failure}
      <li class="chat__turn chat__turn--assistant">
        <div class="chat__failure" role="alert">
          <p>{failure.message}</p>
          {#if failure.unavailable}
            <Button size="sm" variant="outline" onclick={onWriteByHand}>
              {m.library_interview_write_by_hand()}
            </Button>
          {:else}
            <Button size="sm" variant="outline" onclick={onRetry}>
              <RotateCcw aria-hidden="true" />
              {m.library_interview_retry()}
            </Button>
          {/if}
        </div>
      </li>
    {/if}
  </ol>

  {#if choices.length > 0 && !thinking}
    <div class="chat__choices" role="group" aria-label={m.library_interview_suggestions()}>
      {#each choices as choice (choice)}
        <button type="button" class="chat__choice" onclick={() => send(choice)}>{choice}</button>
      {/each}
    </div>
  {/if}

  <form class="chat__compose" onsubmit={submit}>
    <textarea
      class="chat__input"
      bind:value={draft}
      onkeydown={sendOnEnter}
      rows="1"
      maxlength={maxLength}
      placeholder={m.library_interview_input_placeholder()}
      aria-label={m.library_interview_input_label()}
    ></textarea>
    <Button type="submit" size="icon" disabled={!canSend} aria-label={m.library_interview_send()}>
      <ArrowUp aria-hidden="true" />
    </Button>
  </form>
</section>

<style>
  .chat {
    display: grid;
    grid-template-rows: 1fr auto auto;
    gap: var(--space-3);
    min-height: 0;
  }

  .chat__transcript {
    display: grid;
    align-content: start;
    gap: var(--space-2);
    min-height: 12rem;
    margin: 0;
    padding: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    list-style: none;
  }

  .chat__turn {
    display: flex;
  }

  .chat__turn--user {
    justify-content: flex-end;
  }

  .chat__bubble {
    max-width: min(88%, 32rem);
    margin: 0;
    padding: var(--space-2) var(--space-3);
    color: var(--color-foreground);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: var(--color-fill);
    border-radius: var(--card-nested-radius);
  }

  .chat__turn--user .chat__bubble {
    color: var(--color-primary-foreground);
    background: var(--color-primary);
  }

  .chat__progress {
    display: grid;
    gap: var(--space-1_5);
    margin: 0;
    list-style: none;
  }

  .chat__step {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    color: var(--color-foreground-muted);
  }

  .chat__step.is-current {
    color: var(--color-foreground);
  }

  .chat__step :global(svg) {
    flex-shrink: 0;
    width: var(--space-3_5);
    height: var(--space-3_5);
    color: var(--color-success);
  }

  .chat__step .chat__dot {
    flex-shrink: 0;
    margin-inline: var(--space-1);
  }

  .chat__bubble--typing {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    min-height: var(--space-9);
  }

  .chat__dot {
    width: var(--space-1_5);
    height: var(--space-1_5);
    background: var(--color-foreground-subtle);
    border-radius: var(--pill-radius);
    animation: chat-dot 1.1s ease-in-out infinite;
  }

  .chat__dot:nth-child(2) {
    animation-delay: 0.15s;
  }

  .chat__dot:nth-child(3) {
    animation-delay: 0.3s;
  }

  .chat__failure {
    display: grid;
    justify-items: start;
    gap: var(--space-2);
    max-width: min(88%, 32rem);
    padding: var(--space-2) var(--space-3);
    color: var(--color-foreground);
    font-size: var(--text-callout);
    border: 1px solid var(--color-border);
    border-radius: var(--card-nested-radius);
  }

  .chat__failure p {
    margin: 0;
  }

  .chat__choices {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .chat__choice {
    min-height: var(--space-9);
    padding: 0 var(--space-3);
    color: var(--color-foreground);
    font: inherit;
    font-size: var(--text-callout);
    background: var(--color-surface);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--pill-radius);
    cursor: pointer;
    transition:
      background-color var(--duration-fast) var(--ease-standard),
      transform var(--duration-fast) var(--ease-out);
  }

  .chat__choice:active {
    transform: scale(0.97);
  }

  .chat__choice:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }

  @media (hover: hover) and (pointer: fine) {
    .chat__choice:hover {
      background: var(--color-fill-hover);
    }
  }

  .chat__compose {
    display: flex;
    gap: var(--space-2);
    align-items: flex-end;
  }

  .chat__input {
    flex: 1;
    min-width: 0;
    min-height: var(--space-10);
    max-height: 9rem;
    padding: var(--space-2) var(--space-3);
    color: var(--color-foreground);
    font: inherit;
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
    field-sizing: content;
    resize: none;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-nested-radius);
    outline: none;
  }

  .chat__input:focus-visible {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 3px var(--color-accent-soft);
  }

  @media (pointer: coarse) {
    .chat__input {
      font-size: var(--text-body-lg);
    }

    .chat__choice {
      min-height: var(--space-11);
    }
  }

  @keyframes chat-dot {
    0%,
    80%,
    100% {
      opacity: 0.35;
    }
    40% {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .chat__dot {
      animation: none;
    }
  }
</style>
