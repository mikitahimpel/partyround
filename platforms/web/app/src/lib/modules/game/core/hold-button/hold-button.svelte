<script lang="ts">
  import type { Snippet } from "svelte";
  import { Button, type ButtonSize } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";
  import { Clock, msLeft, secondsLeft } from "../timing/clock.svelte";
  import { haptic } from "../timing/haptic";

  type Props = {
    /** Until when the moment stays up (the room's clock, ms); undefined when it is not held. */
    until: number | undefined;
    /** The hold the engine sets for this moment, so the ring drains over its whole length. */
    holdMs: number;
    size?: ButtonSize;
    disabled?: boolean;
    class?: string;
    /** The plain step, once the hold is over. */
    onPress: () => void;
    /** The same step marked early, for a long press while the ring still runs. */
    onSkip: () => void;
    children: Snippet;
  };

  let {
    until,
    holdMs,
    size = "lg",
    disabled = false,
    class: className,
    onPress,
    onSkip,
    children,
  }: Props = $props();

  // Long enough that a tap never skips, short enough that a host in a hurry is not slowed.
  const LONG_PRESS_MS = 600;
  // The ring's circumference in its own 24-unit box (r = 10), which the dash arrays count in.
  const RING_LENGTH = 2 * Math.PI * 10;

  const hintId = $props.id();
  const clock = new Clock();
  const held = $derived(until !== undefined && clock.now < until);
  const seconds = $derived(until === undefined ? 0 : secondsLeft(until, clock.now));
  // Date.now() is not reactive, so these settle once per hold and the CSS drain takes over.
  const startMs = $derived(until === undefined ? 0 : msLeft(until, Date.now()));
  const startFraction = $derived(Math.min(1, startMs / holdMs));

  let pressTimer: ReturnType<typeof setTimeout> | undefined;
  let skipped = false;

  function startLongPress() {
    if (!held || disabled) return;
    skipped = false;
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => {
      skipped = true;
      haptic("commit");
      onSkip();
    }, LONG_PRESS_MS);
  }

  function endLongPress() {
    clearTimeout(pressTimer);
    pressTimer = undefined;
  }

  function click() {
    if (disabled) return;
    if (held || skipped) {
      skipped = false;
      return;
    }
    haptic("commit");
    onPress();
  }

  function keydown(event: KeyboardEvent) {
    if (event.repeat) return;
    if (event.key === "Enter" || event.key === " ") startLongPress();
  }

  $effect(() => endLongPress);
</script>

<Button
  {size}
  {disabled}
  class={`hold-button ${className ?? ""}`}
  data-held={held ? "" : undefined}
  aria-describedby={held ? hintId : undefined}
  onclick={click}
  onpointerdown={startLongPress}
  onpointerup={endLongPress}
  onpointerleave={endLongPress}
  onpointercancel={endLongPress}
  onkeydown={keydown}
  onkeyup={endLongPress}
  oncontextmenu={(event: MouseEvent) => held && event.preventDefault()}
>
  {#if held}
    {#key until}
      <span class="hold-button__ring" data-testid="hold-ring" aria-hidden="true">
        <!-- "size-": the button sizes other icons; this ring fills its own box. -->
        <svg class="size-ring" viewBox="0 0 24 24">
          <circle class="hold-button__track" cx="12" cy="12" r="10" />
          <circle
            class="hold-button__drain"
            cx="12"
            cy="12"
            r="10"
            style:--ring={RING_LENGTH}
            style:--start={startFraction}
            style:--run={`${startMs}ms`}
          />
        </svg>
        <span class="hold-button__seconds">{seconds}</span>
      </span>
    {/key}
  {/if}
  {@render children()}
</Button>
{#if held}
  <span id={hintId} class="visually-hidden">
    {m.game_hold_seconds({ seconds })}. {m.game_hold_skip_hint()}
  </span>
{/if}

<style>
  /* Held, the button keeps its place, fill and label, a shade quieter: the ring says why. */
  :global(.hold-button[data-held]) {
    opacity: 0.8;
    -webkit-touch-callout: none;
    user-select: none;
  }

  .hold-button__ring {
    position: relative;
    display: inline-grid;
    place-items: center;
    inline-size: var(--space-7);
    block-size: var(--space-7);
    flex: none;
  }

  .hold-button__ring svg {
    position: absolute;
    inset: 0;
    inline-size: 100%;
    block-size: 100%;
    transform: rotate(-90deg);
  }

  .hold-button__ring circle {
    fill: none;
    stroke: currentColor;
    stroke-width: 3;
  }

  .hold-button__track {
    opacity: 0.3;
  }

  .hold-button__drain {
    stroke-linecap: round;
    stroke-dasharray: var(--ring);
    animation: hold-drain var(--run) linear forwards;
  }

  .hold-button__seconds {
    font-size: var(--text-caption);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }

  @keyframes hold-drain {
    from {
      stroke-dashoffset: calc(var(--ring) * (1 - var(--start)));
    }
    to {
      stroke-dashoffset: var(--ring);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .hold-button__drain {
      animation: none;
      stroke-dashoffset: 0;
    }
  }
</style>
