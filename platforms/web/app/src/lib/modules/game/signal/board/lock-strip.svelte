<script lang="ts">
  import type { LockMark } from "@partyround/game-signal";
  import { PlayerAvatar } from "@partyround/ui/avatar";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    locks: ReadonlyArray<LockMark>;
    waitingCount: number;
  };

  let { locks, waitingCount }: Props = $props();
</script>

<div class="lock-strip" aria-live="polite">
  {#each locks as lock (lock.player.id)}
    <span class="lock-chip">
      <PlayerAvatar name={lock.player.name} size="sm" />
      <span class="lock-chip__name">{lock.player.isYou ? m.game_signal_you() : lock.player.name}</span>
      <span class="lock-chip__when">{m.game_signal_locked_after({ number: lock.afterClue })}</span>
    </span>
  {/each}
  {#if waitingCount > 0}
    <span class="lock-strip__waiting">{m.game_signal_still_thinking({ count: waitingCount })}</span>
  {/if}
</div>

<style>
  .lock-strip {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    min-height: 2.25rem;
  }

  .lock-chip {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1_5);
    padding: var(--space-1) var(--space-2_5) var(--space-1) var(--space-1);
    font-size: var(--text-callout);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--pill-radius);
    animation: lock-chip-in var(--duration-base) var(--ease-out) both;
  }

  .lock-chip__name {
    font-weight: var(--font-weight-medium);
  }

  .lock-chip__when {
    color: var(--color-foreground-subtle);
  }

  .lock-strip__waiting {
    color: var(--color-foreground-subtle);
    font-size: var(--text-callout);
  }

  @keyframes lock-chip-in {
    from {
      opacity: 0;
      transform: scale(0.95);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .lock-chip {
      animation: none;
    }
  }
</style>
