<script lang="ts">
  import type { GameModeId } from "@partyround/schema";
  import { GAME_ART } from "./game-art";

  type Props = { gameId: GameModeId; size?: "sm" | "md" | "lg" };

  let { gameId, size = "md" }: Props = $props();
</script>

<span class="game-prop game-prop--{size}" aria-hidden="true">
  <img src={GAME_ART[gameId].image} alt="" loading="lazy" decoding="async" />
</span>

<style>
  .game-prop {
    position: relative;
    display: block;
    flex-shrink: 0;
    overflow: hidden;
    background: radial-gradient(ellipse at 50% 45%, oklch(0.3 0.03 50), oklch(0.18 0.006 60) 70%);
    border-radius: var(--radius-lg);
  }

  .game-prop--sm {
    width: var(--space-10);
    height: var(--space-10);
    border-radius: var(--radius-md);
  }

  .game-prop--md {
    width: var(--space-16);
    height: var(--space-16);
  }

  .game-prop--lg {
    width: 100%;
    aspect-ratio: 16 / 9;
  }

  .game-prop img {
    position: absolute;
    inset: 12%;
    width: 76%;
    height: 76%;
    object-fit: contain;
  }
</style>
