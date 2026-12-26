<script lang="ts">
  import { formatClock, secondsLeft } from "./board";
  import { useNow } from "./now.svelte";

  type Props = { endsAt: number; label: string };
  let { endsAt, label }: Props = $props();

  // The last stretch turns to the accent so the room notices time running out.
  const URGENT_SECONDS = 5;

  const now = useNow();
  const seconds = $derived(secondsLeft(endsAt, now.current));
</script>

<span class={["timer", { "is-urgent": seconds <= URGENT_SECONDS }]} role="timer" aria-label={label}>
  {formatClock(seconds)}
</span>

<style>
  .timer {
    display: inline-flex;
    align-items: center;
    padding: 0.2em 0.65em;
    font-size: 1.6em;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    background: var(--color-surface-raised);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-full);
    transition: color var(--duration-base) var(--ease-out);
  }

  .timer.is-urgent {
    color: var(--color-accent-text);
    border-color: var(--color-accent);
  }
</style>
