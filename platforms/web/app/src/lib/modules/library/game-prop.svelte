<script lang="ts">
  import type { GameModeId } from "@partyround/schema";
  import { Mark } from "$lib/components/mark";
  import { Prop } from "$lib/components/prop";
  import { GAME_ART } from "./game-art";

  type Props = { gameId: GameModeId; size?: "sm" | "md" | "lg" };

  let { gameId, size = "md" }: Props = $props();
</script>

<!-- Small slots take the game's token, which reads at a glance; the wide card shows its stage. -->
{#if size === "lg"}
  <span class="game-prop"><Prop name={GAME_ART[gameId].prop} /></span>
{:else}
  <Mark name={gameId} size={size === "sm" ? "var(--space-10)" : "var(--space-16)"} />
{/if}

<style>
  /* The prop stands on the card's own surface, like every other card with a prop. */
  .game-prop {
    --prop-slot: var(--prop-slot-lg);
    display: grid;
    flex-shrink: 0;
    width: 100%;
  }
</style>
