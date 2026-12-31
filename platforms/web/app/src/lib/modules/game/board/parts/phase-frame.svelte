<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ScoreLine } from "@partyround/game-board";
  import { Badge } from "@partyround/ui/badge";
  import { Section } from "@partyround/ui/section";
  import { GamePhase } from "$lib/modules/game/core";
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

  let { title, detail, isHost, scores, aside, children, actions: steps }: Props = $props();
</script>

<!-- One card for every phase: what is happening as its heading, with the host's badge and a
     countdown on that line; the moment's content (the question card becomes a part of it, not a
     card of its own); and the host's step at its foot. The scores stand beside it on a wide
     screen and under it on a phone. -->
<GamePhase class="board-phase">
  <div class="board-phase__body">
    <Section {title} description={detail} level={2} footer={steps ? stageFooter : undefined}>
      {#snippet actions()}
        {#if isHost}<Badge variant="neutral">{m.game_board_host_badge()}</Badge>{/if}
        {@render aside?.()}
      {/snippet}
      {@render children()}
    </Section>
    {#if scores.length > 0}
      <div class="board-phase__scores"><ScoreList {scores} /></div>
    {/if}
  </div>
</GamePhase>

{#snippet stageFooter()}{@render steps?.()}{/snippet}

<style>
  .board-phase__body {
    display: grid;
    gap: var(--page-gap);
    min-width: 0;
  }

  .board-phase__scores {
    min-width: 0;
  }

  /* The scores take the room's rail width beside the stage card, at their natural height. */
  @media (min-width: 1024px) {
    .board-phase__body {
      grid-template-columns: minmax(0, 1fr) var(--rail-width);
      align-items: start;
    }
  }
</style>
