<script lang="ts">
  import { Clock, msLeft, secondsLeft } from "$lib/modules/game/core";

  /** The moment the control's step may go, on the room's clock (ms). */
  let { until }: { until: number } = $props();

  // The ring's circumference in its own 24-unit box (r = 10), which the dash arrays count in.
  const RING_LENGTH = 2 * Math.PI * 10;

  const clock = new Clock();
  const seconds = $derived(secondsLeft(until, clock.now));
  // Read once per hold: the ring drains from full over what was left when the moment arrived.
  const startMs = $derived(msLeft(until, Date.now()));
</script>

{#key until}
  <span class="ring" aria-hidden="true">
    <svg viewBox="0 0 24 24">
      <circle class="track" cx="12" cy="12" r="10" />
      <circle
        class="drain"
        cx="12"
        cy="12"
        r="10"
        style:--ring={RING_LENGTH}
        style:--run={`${startMs}ms`}
      />
    </svg>
    <span class="seconds">{seconds}</span>
  </span>
{/key}

<style>
  .ring {
    position: relative;
    display: inline-grid;
    place-items: center;
    width: var(--space-10);
    height: var(--space-10);
    margin-right: var(--space-3_5);
    vertical-align: middle;
  }

  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
  }

  circle {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.5;
  }

  .track {
    opacity: 0.3;
  }

  .drain {
    stroke-linecap: round;
    stroke-dasharray: var(--ring);
    animation: drain var(--run) linear forwards;
  }

  .seconds {
    font-size: 18px;
    font-variant-numeric: tabular-nums;
  }

  @keyframes drain {
    to {
      stroke-dashoffset: var(--ring);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .drain {
      animation: none;
    }
  }
</style>
