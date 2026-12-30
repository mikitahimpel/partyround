<script lang="ts">
  import Sparkles from "@lucide/svelte/icons/sparkles";
  import * as m from "$lib/paraglide/messages";
</script>

<section class="planning-waiting" aria-labelledby="planning-waiting-title">
  <span class="planning-waiting__icon" aria-hidden="true"><Sparkles /></span>
  <div class="planning-waiting__copy">
    <h2 id="planning-waiting-title">{m.game_quiz_planning_attendee_title()}</h2>
    <p>{m.game_quiz_planning_attendee_copy()}</p>
  </div>
  <p class="planning-waiting__status" role="status">
    <span class="planning-waiting__pulse" aria-hidden="true"></span>
    {m.game_quiz_planning_waiting()}
  </p>
</section>

<style>
  .planning-waiting {
    display: grid;
    justify-items: start;
    gap: var(--space-4);
    padding: var(--space-6) var(--card-padding);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-xs);
  }

  .planning-waiting__icon {
    display: grid;
    place-items: center;
    width: var(--space-11);
    height: var(--space-11);
    color: var(--color-accent-text);
    background: var(--color-accent-soft);
    border-radius: var(--card-nested-radius);
  }

  .planning-waiting__icon :global(svg) {
    width: var(--space-5);
    height: var(--space-5);
  }

  .planning-waiting__copy {
    display: grid;
    gap: var(--space-1_5);
  }

  .planning-waiting__copy h2 {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    line-height: var(--text-title-2--line-height);
    letter-spacing: var(--text-title-2--letter-spacing);
  }

  .planning-waiting__copy p {
    max-width: 46ch;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .planning-waiting__status {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    padding-top: var(--space-4);
    width: 100%;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
    border-top: 1px solid var(--color-border);
  }

  .planning-waiting__pulse {
    width: var(--space-2);
    height: var(--space-2);
    background: var(--color-accent);
    border-radius: var(--pill-radius);
    animation: planning-waiting-pulse 1.6s ease-in-out infinite;
  }

  @media (min-width: 1024px) {
    .planning-waiting {
      padding: var(--card-padding);
    }
  }

  @keyframes planning-waiting-pulse {
    50% {
      opacity: 0.35;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .planning-waiting__pulse {
      animation: none;
    }
  }
</style>
