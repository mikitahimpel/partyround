<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ScoreLine } from "@partyround/game-board";
  import { ActionBar } from "@partyround/ui/action-bar";
  import { Badge } from "@partyround/ui/badge";
  import { GamePhase, GamePhaseHeader } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import ScoreList from "./score-list.svelte";

  type Props = {
    title: string;
    detail?: string;
    isHost: boolean;
    scores: ReadonlyArray<ScoreLine>;
    aside?: Snippet;
    children: Snippet;
    actions?: Snippet;
  };

  let { title, detail, isHost, scores, aside, children, actions }: Props = $props();
</script>

<!-- One frame for every phase: what is happening, the moment's content, the scores beside it on
     a wide screen and under it on a phone, and the actions along the bottom. -->
<GamePhase class="board-phase">
  <GamePhaseHeader boxed>
    <div>
      <h2>{title}</h2>
      {#if detail}<p>{detail}</p>{/if}
    </div>
    <div class="board-phase__aside">
      {#if isHost}<Badge variant="outline">{m.game_board_host_badge()}</Badge>{/if}
      {@render aside?.()}
    </div>
  </GamePhaseHeader>
  <div class="board-phase__body">
    <div class="board-phase__main">
      {@render children()}
    </div>
    {#if scores.length > 0}
      <div class="board-phase__scores"><ScoreList {scores} /></div>
    {/if}
  </div>
  {#if actions}
    <ActionBar>{@render actions()}</ActionBar>
  {/if}
</GamePhase>

<style>
  .board-phase__aside {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  .board-phase__body {
    display: grid;
    gap: var(--space-4);
    min-width: 0;
  }

  .board-phase__main {
    display: grid;
    align-content: start;
    gap: var(--space-4);
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .board-phase__body {
      grid-template-columns: minmax(0, 1fr) 18rem;
      align-items: start;
    }
  }
</style>
