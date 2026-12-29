<script lang="ts" module>
  /**
   * A load that answers faster than this shows nothing in between: a loading state that appears
   * for a frame or two reads as a flicker, not as progress.
   */
  export const LOADING_REVEAL_DELAY_MS = 150;

  /**
   * One wait can pass through two loading states (the room page waits for the room, then its
   * game waits for the socket). When a shown one gives way to the next within this window, the
   * next shows at once instead of blanking for the reveal delay.
   */
  const HANDOFF_MS = 50;

  let lastShownAt = Number.NEGATIVE_INFINITY;
</script>

<script lang="ts">
  import { onDestroy, onMount, type Snippet } from "svelte";

  type Props = {
    children: Snippet;
    delayMs?: number;
  };

  let { children, delayMs = LOADING_REVEAL_DELAY_MS }: Props = $props();

  let revealed = $state(false);
  let revealTimer: ReturnType<typeof setTimeout> | null = null;

  function reveal() {
    revealed = true;
  }

  onMount(() => {
    const continuesShownLoading = performance.now() - lastShownAt < HANDOFF_MS;
    if (continuesShownLoading) {
      reveal();
      return;
    }
    revealTimer = setTimeout(reveal, delayMs);
  });

  onDestroy(() => {
    if (revealTimer) clearTimeout(revealTimer);
    if (revealed) lastShownAt = performance.now();
  });
</script>

{#if revealed}
  {@render children()}
{/if}
