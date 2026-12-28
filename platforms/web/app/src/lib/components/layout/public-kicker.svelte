<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    variant?: "default" | "cyan" | "yellow";
    children: Snippet;
  };
  let { variant = "default", children }: Props = $props();
</script>

<span class="public-kicker public-kicker--{variant}">{@render children()}</span>

<style>
  .public-kicker {
    --kicker-dot: var(--color-accent);
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    width: fit-content;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-caption--line-height);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .public-kicker::before {
    width: 0.375rem;
    height: 0.375rem;
    content: "";
    background: var(--kicker-dot);
    border-radius: var(--radius-full);
  }

  .public-kicker--cyan {
    --kicker-dot: var(--color-player-4);
  }

  .public-kicker--yellow {
    --kicker-dot: var(--color-player-2);
  }
</style>
