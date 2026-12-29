<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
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

{#if submitted}
  <div class="submit-bar submit-bar--done" role="status">
    <span class="submit-bar__icon" aria-hidden="true"><Check strokeWidth={2.5} /></span>
    <span class="submit-bar__copy">
      <strong>{doneTitle}</strong>
      <span>{progressLabel}</span>
    </span>
  </div>
{:else}
  <div class="submit-bar">
    <p id="quiz-submit-hint" class="submit-bar__hint" aria-live="polite">{hint}</p>
    <Button
      size="lg"
      class="submit-bar__button"
      disabled={!canSubmit}
      aria-describedby="quiz-submit-hint"
      onclick={onSubmit}
    >
      {m.game_quiz_playing_submit_answer()}
    </Button>
  </div>
{/if}

<style>
  .submit-bar {
    display: grid;
    gap: var(--space-3);
    align-items: center;
  }

  .submit-bar__hint {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .submit-bar :global(.submit-bar__button) {
    width: 100%;
  }

  .submit-bar--done {
    grid-template-columns: auto minmax(0, 1fr);
    animation: submit-bar-in var(--duration-base) var(--ease-out);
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

  @media (min-width: 1024px) {
    .submit-bar:not(.submit-bar--done) {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: var(--space-4);
    }

    .submit-bar :global(.submit-bar__button) {
      width: auto;
      min-width: 12rem;
    }
  }

  @keyframes submit-bar-in {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }
</style>
