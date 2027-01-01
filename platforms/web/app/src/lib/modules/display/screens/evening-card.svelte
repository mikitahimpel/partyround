<script lang="ts">
  import { stageColors } from "@partyround/display-model";
  import type { Evening, EveningScore } from "@partyround/client-display";
  import type { UiLocale } from "@partyround/schema";
  import StageCard from "../kit/stage-card.svelte";
  import StageText from "../kit/stage-text.svelte";
  import * as m from "$lib/paraglide/messages";

  // The card takes the hero card's place in the lobby: as wide, beside the code and QR.
  const CARD_WIDTH = 820;

  type Props = { evening: Evening; nextTitle: string; locale: UiLocale };
  let { evening, nextTitle, locale }: Props = $props();

  const inRoom = $derived({ locale });
</script>

{#snippet scores(rows: ReadonlyArray<EveningScore>)}
  <ol class="scores">
    {#each rows as row, index (row.playerId)}
      <li class="score">
        <StageText role="body" color={stageColors.textFaint}>{index + 1}</StageText>
        <StageText role="body" lines={1}>{row.name}</StageText>
        <StageText role="body" mono>{row.points}</StageText>
      </li>
    {/each}
  </ol>
{/snippet}

<!-- Between games the lobby's showcase becomes the evening so far: what comes next, how the last
     game ended and who leads the evening. -->
<StageCard style="width: {CARD_WIDTH}px; align-self: stretch; flex: none">
  <div class="evening">
    <div class="block">
      <StageText role="eyebrow" color={stageColors.textMuted}>
        {m.display_evening_next({}, inRoom)}
      </StageText>
      <StageText role="title" lines={1}>{nextTitle}</StageText>
    </div>
    <div class="columns">
      <div class="block">
        <StageText role="eyebrow" color={stageColors.textMuted}>
          {m.display_evening_last_game({}, inRoom)}
        </StageText>
        {@render scores(evening.lastPodium)}
      </div>
      <div class="block">
        <StageText role="eyebrow" color={stageColors.textMuted}>
          {m.display_evening_score({ count: evening.gamesFinished }, inRoom)}
        </StageText>
        {@render scores(evening.leaders)}
      </div>
    </div>
    <StageText role="body" color={stageColors.textMuted}>
      {m.display_evening_online({ count: evening.online }, inRoom)}
    </StageText>
  </div>
</StageCard>

<style>
  .evening {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--space-8);
    padding: var(--space-10);
  }

  .block {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    min-width: 0;
  }

  .columns {
    display: grid;
    flex: 1;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--space-10);
  }

  .scores {
    display: flex;
    flex-direction: column;
    gap: var(--space-2_5);
  }

  .score {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 8fr) minmax(0, 2fr);
    align-items: baseline;
    gap: var(--space-3);
  }
</style>
