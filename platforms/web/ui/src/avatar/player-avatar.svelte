<script lang="ts">
  import { initials, playerColor } from "./player-color.ts";
  import { seatColors } from "./player-seats.ts";

  type Props = {
    name: string;
    size?: "sm" | "md" | "lg";
  };

  let { name, size = "md" }: Props = $props();

  // In a room a player wears their seat's colour; elsewhere the colour their name hashes to.
  const seatColor = seatColors();
  const color = $derived(seatColor(name) ?? playerColor(name));
</script>

<div class="player-avatar size-{size}" style:--player-color={color}>
  {initials(name)}
</div>

<style>
  .player-avatar {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-full);
    background: var(--player-color);
    color: oklch(0.2 0.01 75);
    font-weight: var(--font-weight-semibold);
    letter-spacing: 0.01em;
    box-shadow: inset 0 0 0 1px oklch(0 0 0 / 0.08);
  }
  .size-sm {
    width: var(--space-6);
    height: var(--space-6);
    font-size: var(--text-micro);
  }
  .size-md {
    width: var(--space-8);
    height: var(--space-8);
    font-size: var(--text-caption);
  }
  .size-lg {
    width: var(--space-12);
    height: var(--space-12);
    font-size: var(--text-title-3);
  }
</style>
