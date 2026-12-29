<script lang="ts">
  import { tick, type Snippet } from "svelte";
  import { ArrowUp, Check, RotateCcw } from "@lucide/svelte";
  import type { WritingProgress } from "@partyround/client-session";
  import type { InterviewMessage } from "@partyround/protocol-library";
  import { Button } from "@partyround/ui/button";
  import { Textarea } from "@partyround/ui/textarea";
  import { Mark } from "$lib/components/mark";
  import * as m from "$lib/paraglide/messages";
  import type { InterviewFailure } from "./interview-failure";

  type Props = {
    messages: ReadonlyArray<InterviewMessage>;
    choices: ReadonlyArray<string>;
    /** Typing dots, then the steps of writing a plan, while a turn runs. */
    progress: WritingProgress;
    /** The words of each writing step, in order. */
    progressSteps: ReadonlyArray<string>;
    failure: InterviewFailure | undefined;
    maxLength: number;
    /** A line over the conversation, inside the card (the brief's chips on a phone). */
    head?: Snippet;
    /** Content after the last message, inside the conversation (the plan on a phone). */
    after?: Snippet;
    /** A bar over the composer (the plan's Save and Edit on a phone). */
    footer?: Snippet;
    onSend: (text: string) => void;
    onRetry: () => void;
    onWriteByHand: () => void;
  };

  let {
    messages,
    choices,
    progress,
    progressSteps,
    failure,
    maxLength,
    head,
    after,
    footer,
    onSend,
    onRetry,
    onWriteByHand,
  }: Props = $props();

  let draft = $state("");
  let transcript: HTMLOListElement | undefined = $state();

  const thinking = $derived(progress._tag !== "Idle");
  const canSend = $derived(!thinking && draft.trim().length > 0);
  const currentStep = $derived(progress._tag === "Writing" ? progress.step : -1);

  // Each new message, the typing dots or a writing step scrolls into view, as in any chat.
  $effect(() => {
    void messages.length;
    void currentStep;
    void thinking;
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

<!-- One card holds the whole conversation, the composer included, so it is clear where the
     chat ends. Its height is fixed by the page; the transcript scrolls inside it. -->
<section class="chat" aria-label={m.library_interview_chat_label()}>
  {#if head}<div class="chat__head">{@render head()}</div>{/if}

  <ol class="chat__transcript" bind:this={transcript} aria-live="polite">
    {#each messages as message, index (index)}
      <li class="chat__turn chat__turn--{message.role}">
        {#if message.role === "assistant"}
          <Mark name="partyround" size="var(--space-7)" />
        {/if}
        <p class="chat__text">{message.text}</p>
      </li>
    {/each}
    {#if thinking}
      <li class="chat__turn chat__turn--assistant">
        <Mark name="partyround" size="var(--space-7)" />
        {#if currentStep < 0}
          <p class="chat__text chat__typing" aria-label={m.library_interview_thinking()}>
            <span class="chat__dot"></span><span class="chat__dot"></span><span class="chat__dot"
            ></span>
          </p>
        {:else}
          <ol class="chat__progress" aria-label={m.library_interview_progress_label()}>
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
        <Mark name="partyround" size="var(--space-7)" />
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
    {#if after && !thinking}
      <li class="chat__after">{@render after()}</li>
    {/if}
    {#if choices.length > 0 && !thinking}
      <li class="chat__choices" role="group" aria-label={m.library_interview_suggestions()}>
        {#each choices as choice (choice)}
          <button type="button" class="chat__choice" onclick={() => send(choice)}>
            {choice}
          </button>
        {/each}
      </li>
    {/if}
  </ol>

  {#if footer}<div class="chat__footer">{@render footer()}</div>{/if}

  <form class="chat__compose" onsubmit={submit}>
    <Textarea
      class="chat__input"
      bind:value={draft}
      onkeydown={sendOnEnter}
      rows={1}
      maxlength={maxLength}
      placeholder={m.library_interview_input_placeholder()}
      aria-label={m.library_interview_input_label()}
    />
    <Button
      type="submit"
      size="icon"
      class="chat__send"
      disabled={!canSend}
      aria-label={m.library_interview_send()}
    >
      <ArrowUp aria-hidden="true" />
    </Button>
  </form>
</section>

<style>
  .chat {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    overflow: hidden;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-xs);
  }

  .chat__head {
    flex-shrink: 0;
    padding: var(--space-3) var(--card-padding);
    border-bottom: 1px solid var(--color-border);
  }

  /* Messages gather at the bottom, by the composer, as in any chat. */
  .chat__transcript {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--space-3_5);
    min-height: 0;
    margin: 0;
    padding: var(--card-padding);
    overflow-y: auto;
    overscroll-behavior: contain;
    list-style: none;
  }

  .chat__transcript > :first-child {
    margin-top: auto;
  }

  .chat__turn {
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
  }

  .chat__turn :global(.mark) {
    flex-shrink: 0;
  }

  .chat__turn--user {
    justify-content: flex-end;
  }

  .chat__text {
    max-width: min(100%, 34rem);
    margin: 0;
    padding-top: var(--space-0_5);
    color: var(--color-foreground);
    font-size: var(--text-body-lg);
    line-height: var(--text-body-lg--line-height);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .chat__turn--user .chat__text {
    max-width: min(88%, 30rem);
    padding: var(--space-2) var(--space-3_5);
    background: var(--color-fill);
    border-radius: var(--card-nested-radius);
  }

  .chat__progress {
    display: grid;
    gap: var(--space-1_5);
    margin: 0;
    padding: var(--space-0_5) 0 0;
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

  .chat__typing {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    min-height: var(--space-7);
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
    max-width: min(100%, 34rem);
    color: var(--color-foreground);
    font-size: var(--text-body);
  }

  .chat__failure p {
    margin: 0;
  }

  .chat__after {
    padding-left: calc(var(--space-7) + var(--space-3));
  }

  .chat__choices {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    padding-left: calc(var(--space-7) + var(--space-3));
  }

  .chat__choice {
    min-height: var(--control-height-md);
    padding: 0 var(--space-3_5);
    color: var(--color-foreground);
    font: inherit;
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
    background: var(--color-surface-raised);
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

  .chat__footer {
    display: grid;
    flex-shrink: 0;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2_5);
    padding: var(--space-3) var(--card-padding) 0;
    border-top: 1px solid var(--color-border);
  }

  /* Two words each at most, side by side on a 360px phone: the buttons go without icons. */
  .chat__footer :global(svg) {
    display: none;
  }

  .chat__footer + .chat__compose {
    border-top: 0;
  }

  .chat__compose {
    display: flex;
    flex-shrink: 0;
    gap: var(--space-2_5);
    align-items: flex-end;
    padding: var(--space-3_5) var(--card-padding);
    border-top: 1px solid var(--color-border);
  }

  /* One line tall like the send button beside it, growing with the text up to a few lines. */
  .chat__compose :global(.chat__input) {
    flex: 1;
    min-height: var(--control-height-lg);
    max-height: 9rem;
    padding-block: calc((var(--control-height-lg) - var(--text-body-lg--line-height)) / 2 - 1px);
    font-size: var(--text-body-lg);
    line-height: var(--text-body-lg--line-height);
    field-sizing: content;
    resize: none;
  }

  /* A long hint stays on one line, so the empty composer is as tall as the button. */
  .chat__compose :global(.chat__input::placeholder) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .chat__compose :global(.chat__send) {
    --btn-height: var(--control-height-lg);
    flex-shrink: 0;
  }

  /* On a phone the plan takes the card's full width rather than sitting under the avatar. */
  @media (max-width: 639px) {
    .chat__after {
      padding-left: 0;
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
