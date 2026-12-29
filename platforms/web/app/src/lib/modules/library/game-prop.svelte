<script lang="ts">
  import type { GameModeId } from "@partyround/schema";
  import { Mark } from "$lib/components/mark";
  import { GAME_ART } from "./game-art";

  type Props = { gameId: GameModeId; size?: "sm" | "md" | "lg" };

  let { gameId, size = "md" }: Props = $props();
</script>

<!-- Small slots take the game's token, which reads at a glance; the wide card shows its stage. -->
{#if size === "lg"}
  <span class="game-prop" aria-hidden="true">
    <img src={GAME_ART[gameId].image} alt="" loading="lazy" decoding="async" />
  </span>
{:else}
  <Mark name={gameId} size={size === "sm" ? "var(--space-10)" : "var(--space-16)"} />
{/if}

<style>
  .game-prop {
    position: relative;
    display: block;
    flex-shrink: 0;
    width: 100%;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    background: var(--color-stage);
    border-radius: var(--card-nested-radius);
  }

  .game-prop img {
    position: absolute;
    inset: 12%;
    width: 76%;
    height: 76%;
    object-fit: contain;
  }
</style>
