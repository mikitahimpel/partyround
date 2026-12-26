<script lang="ts">
  import * as m from "$lib/paraglide/messages";

  type Props = {
    answered: number;
    total: number;
  };
  let { answered, total }: Props = $props();

  const ratio = $derived(total > 0 ? Math.min(1, Math.max(0, answered / total)) : 0);
</script>

<div class="answer-progress">
  <span class="answer-progress__count" role="status" aria-live="polite">
    {m.game_quiz_playing_progress_value({ answered, total })}
  </span>
  <div class="answer-progress__track" aria-hidden="true">
    <span class="answer-progress__fill" style:transform="scaleX({ratio})"></span>
  </div>
</div>

<style>
  .answer-progress {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: var(--space-3);
  }

  .answer-progress__count {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
    font-variant-numeric: tabular-nums;
  }

  .answer-progress__track {
    height: var(--space-1);
    overflow: hidden;
    background: var(--color-fill);
    border-radius: var(--radius-full);
  }

  .answer-progress__fill {
    display: block;
    height: 100%;
    background: var(--color-foreground);
    border-radius: inherit;
    transform-origin: left center;
    transition: transform var(--duration-slow) var(--ease-out);
  }
</style>
