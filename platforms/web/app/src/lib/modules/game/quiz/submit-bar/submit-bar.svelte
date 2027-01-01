<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import { ActionBar } from "@partyround/ui/action-bar";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    submitted: boolean;
    hint: string;
    /** Shown under the confirmation once the answer is in, e.g. "4/6 answered". */
    progressLabel: string;
    canSubmit?: boolean;
    /** The confirmation once the answer is in; "Answer submitted" unless a teammate sent it. */
    doneTitle?: string;
    onSubmit: () => void;
  };
  let {
    submitted,
    hint,
    progressLabel,
    canSubmit = false,
    doneTitle = m.game_quiz_playing_progress_submitted(),
    onSubmit,
  }: Props = $props();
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
          <strong>{doneTitle}</strong>
          <span>{progressLabel}</span>
        </span>
      </div>
    {:else}
      <p id="quiz-submit-hint" class="submit-bar__hint" aria-live="polite">{hint}</p>
    {/if}
  {/snippet}
  {#if !submitted}
    <Button
      size="lg"
      disabled={!canSubmit}
      aria-describedby="quiz-submit-hint"
      onclick={onSubmit}
    >
      {m.game_quiz_playing_submit_answer()}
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

  .submit-bar__copy strong {
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
  }

  /* The hint and the confirmation take the bar's leading edge and whatever room is left. */
  :global(.submit-bar .action-bar__secondary) {
    flex: 1 1 12rem;
    min-width: 0;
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
