<script lang="ts">
  import { Clock, msLeft, secondsLeft } from "./clock.svelte";

  type Props = {
    deadline: number;
    windowMs: number;
    label: string;
  };

  let { deadline, windowMs, label }: Props = $props();

  // Seconds at or below this read as urgent, so the readout turns to the warning colour.
  const URGENT_SECONDS = 5;

  const clock = new Clock();
  const seconds = $derived(secondsLeft(deadline, clock.now));
  // Date.now() is not reactive, so these settle once per deadline and the CSS drain takes over.
  const startMs = $derived(msLeft(deadline, Date.now()));
  const startFraction = $derived(Math.min(1, startMs / windowMs));
</script>

<div
  class={["countdown", seconds <= URGENT_SECONDS && "is-urgent"]}
  role="timer"
  aria-label={label}
>
  <span class="countdown__seconds">{seconds}</span>
  {#key deadline}
    <span class="countdown__track" aria-hidden="true">
      <span
        class="countdown__fill"
        style:--start={startFraction}
        style:--run={`${startMs}ms`}
      ></span>
    </span>
  {/key}
</div>

<style>
  .countdown {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 7.5rem;
    color: var(--color-foreground-muted);
  }

  .countdown__seconds {
    min-width: 2ch;
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
    text-align: right;
    transition: color var(--duration-fast) var(--ease-standard);
  }

  .countdown.is-urgent .countdown__seconds {
    color: var(--color-danger-text);
  }

  .countdown__track {
    position: relative;
    flex: 1;
    height: var(--space-1);
    overflow: hidden;
    background: var(--color-fill);
    border-radius: var(--radius-full);
  }

  /* A countdown is constant motion, so it runs linear on the compositor. */
  .countdown__fill {
    position: absolute;
    inset: 0;
    background: var(--color-foreground);
    border-radius: inherit;
    transform-origin: left center;
    animation: countdown-drain var(--run) linear both;
  }

  .countdown.is-urgent .countdown__fill {
    background: var(--color-danger);
  }

  @keyframes countdown-drain {
    from {
      transform: scaleX(var(--start));
    }
    to {
      transform: scaleX(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .countdown__fill {
      animation: none;
      transform: scaleX(var(--start));
    }
  }
</style>
