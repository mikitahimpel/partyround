<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import { ActionBar } from "@partyround/ui/action-bar";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    submitted: boolean;
    /** The picked answer as the player reads it, named in the button and the confirmation. */
    answerLabel?: string;
    /** How many answers are picked; several are counted, not named. */
    answerCount?: number;
    /** Players still to answer, said under the confirmation. */
    waitingCount: number;
    canSubmit?: boolean;
    /** The confirmation when a teammate sent the answer instead. */
    doneTitle?: string;
    onSubmit: () => void;
  };
  let {
    submitted,
    answerLabel,
    answerCount = 1,
    waitingCount,
    canSubmit = false,
    doneTitle,
    onSubmit,
  }: Props = $props();

  const several = $derived(answerCount > 1);
  // No space may stand before the closing quote.
  const quoted = $derived(answerLabel?.trimEnd());
  const confirmation = $derived.by(() => {
    if (doneTitle) return doneTitle;
    if (several) return m.game_quiz_submitted_count({ count: answerCount });
    if (answerLabel) return m.game_quiz_submitted_named({ answer: answerLabel });
    return m.game_quiz_playing_progress_submitted();
  });
  const waiting = $derived(
    waitingCount > 0
      ? m.game_quiz_waiting_more({ count: waitingCount })
      : m.game_quiz_everyone_answered(),
  );
</script>

<!-- The answer's step: on a phone a bar docked to the screen's foot, on a wider screen in the
     flow under the question. Before the answer is in, what is missing and the button; after, the
     confirmation alone. -->
<ActionBar label={m.game_quiz_playing_submit_answer()} class="submit-bar">
  {#snippet secondary()}
    {#if submitted}
      <div class="submit-bar__done" role="status">
        <span class="submit-bar__icon" aria-hidden="true"><Check strokeWidth={2.5} /></span>
        <span class="submit-bar__copy">
          <strong>{confirmation}</strong>
          <span>{waiting}</span>
        </span>
      </div>
    {:else if !canSubmit}
      <p id="quiz-submit-hint" class="submit-bar__hint" aria-live="polite">
        {m.game_quiz_submit_pick()}
      </p>
    {/if}
  {/snippet}
  {#if !submitted}
    <Button
      size="lg"
      class="submit-bar__button"
      disabled={!canSubmit}
      aria-describedby={canSubmit ? undefined : "quiz-submit-hint"}
      onclick={onSubmit}
    >
      {#if canSubmit && several}
        {m.game_quiz_submit_count({ count: answerCount })}
      {:else if canSubmit && quoted}
        <!-- The answer's name shortens inside its quotes, so the quotes always close. -->
        <span class="submit-bar__send">
          {m.game_quiz_submit_send()}
          <span class="submit-bar__quoted"
            >{m.game_quiz_quote_open()}<span class="submit-bar__answer" title={quoted}
              >{quoted}</span
            >{m.game_quiz_quote_close()}</span
          >
        </span>
      {:else}
        {m.game_quiz_playing_submit_answer()}
      {/if}
    </Button>
  {/if}
</ActionBar>

<style>
  .submit-bar__hint {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .submit-bar__done {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: var(--space-3);
    animation: submit-bar-in var(--duration-base) var(--ease-out) backwards;
  }

  .submit-bar__icon {
    display: grid;
    place-items: center;
    width: var(--space-9);
    height: var(--space-9);
    color: var(--color-success);
    background: var(--color-success-soft);
    border-radius: var(--control-radius);
  }

  .submit-bar__icon :global(svg) {
    width: var(--space-4);
    height: var(--space-4);
  }

  .submit-bar__copy {
    display: grid;
    gap: var(--space-0_5);
    min-width: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
    font-variant-numeric: tabular-nums;
  }

  /* The button is as wide as the bar allows, never wider: a long answer shortens inside its
     quotes, and the closing quote stays. */
  :global(.submit-bar .submit-bar__button) {
    min-width: 0;
    max-width: 100%;
  }

  :global(.submit-bar .action-bar__primary) {
    min-width: 0;
    max-width: 100%;
  }

  /* Beside the hint on a wider screen, the button stays a button's width; the answer shortens. */
  @media (min-width: 480px) {
    :global(.submit-bar .submit-bar__button) {
      max-width: 22rem;
    }
  }

  .submit-bar__send {
    display: inline-flex;
    gap: var(--space-1);
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
  }

  .submit-bar__quoted {
    display: inline-flex;
    flex: 0 1 auto;
    min-width: 0;
  }

  .submit-bar__answer {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* The confirmation is two lines at most: what was sent, then who is still answering; a long
     answer shortens on its line. */
  .submit-bar__copy strong,
  .submit-bar__copy > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .submit-bar__copy strong {
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
  }

  :global(.submit-bar .action-bar__secondary) {
    min-width: 0;
  }

  /* On a wider screen the hint and the confirmation take the bar's leading edge and whatever
     room is left beside the button; a phone's docked bar stacks them over the full-width step. */
  @media (min-width: 480px) {
    :global(.submit-bar .action-bar__secondary) {
      flex: 1 1 12rem;
    }
  }

  @keyframes submit-bar-in {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .submit-bar__done {
      animation: none;
    }
  }
</style>
