<script lang="ts">
  import type { Role } from "@partyround/schema";
  import { seatName, stageColors, type Seats } from "@partyround/display-model";
  import type { WhoAmIView } from "@partyround/game-who-am-i";
  import {
    watcherModel,
    writerTokens,
    writtenLabel,
  } from "@partyround/game-who-am-i-display";
  import { itemIn } from "../../kit/motion";
  import PlayerTokens from "../../kit/player-tokens.svelte";
  import Prop from "../../kit/prop.svelte";
  import StageCard from "../../kit/stage-card.svelte";
  import StageText from "../../kit/stage-text.svelte";
  import PairCard from "./pair-card.svelte";
  import RoleCard from "./role-card.svelte";

  const CARD_WIDTH = 640;
  const STAGE_PROP_BOX = { width: 560, height: 520 };
  const TOKEN_PROP_BOX = { width: 400, height: 380 };
  const TOKEN_ROW_WIDTH = 1300;
  const ARRIVE_STAGGER_MS = 50;

  let { view, seats }: { view: WhoAmIView; seats: Seats } = $props();

  const model = $derived(watcherModel(view, seats));
  const tokens = $derived(writerTokens(view, seats));
  const guesser = $derived(
    model.turnRole ? seatName(seats, model.turnRole.createdTo) : "Someone",
  );
</script>

{#snippet roleGrid(turn: Role | undefined)}
  <div class="grid">
    {#each model.roles as role, index (role.createdTo)}
      <div class="cell" in:itemIn={index * ARRIVE_STAGGER_MS}>
        <RoleCard {role} {seats} isTurn={role === turn} />
      </div>
    {/each}
  </div>
{/snippet}

{#snippet hero(prop: "mystery-role-token" | "who-am-i-stage-cutout", title: string, lead: string)}
  <div class="hero">
    <Prop name={prop} box={TOKEN_PROP_BOX} />
    <div class="copy">
      <StageText role="hero">{title}</StageText>
      <StageText role="lead" color={stageColors.textMuted}>{lead}</StageText>
    </div>
  </div>
{/snippet}

<div class="stage" style="--turn-ring: {stageColors.coral}">
  {#if view._tag === "Writing"}
    <div class="top">
      <StageCard style="width: {CARD_WIDTH}px; flex: none">
        <Prop name="who-am-i-stage-cutout" box={STAGE_PROP_BOX} />
      </StageCard>
      <div class="copy">
        <StageText role="headline">Everyone writes a secret role</StageText>
        <StageText role="lead" color={stageColors.textMuted}>
          Pick a famous name for the player shown. They will have to guess it.
        </StageText>
        <div class="grid">
          {#each model.roles as role, index (role.createdTo)}
            <div class="pair" in:itemIn={index * ARRIVE_STAGGER_MS}>
              <PairCard {role} {seats} written={model.writers.includes(role.createdBy)} />
            </div>
          {/each}
        </div>
      </div>
    </div>
    <div class="footer">
      <PlayerTokens entries={tokens} rowWidth={TOKEN_ROW_WIDTH} />
      <StageText role="body" color={stageColors.textMuted}>{writtenLabel(tokens)}</StageText>
    </div>
  {:else if view._tag === "Guessing"}
    {@render hero(
      "mystery-role-token",
      `${guesser} is guessing`,
      "Yes-or-no questions only. Everyone else knows the answer.",
    )}
    {@render roleGrid(model.turnRole)}
  {:else}
    {@render hero(
      "who-am-i-stage-cutout",
      "Every role revealed",
      `Round ${view.round} is over. Who saw theirs coming?`,
    )}
    {@render roleGrid(undefined)}
  {/if}
</div>

<style>
  .stage {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 32px;
    height: 100%;
  }

  .top {
    display: flex;
    flex: 1;
    gap: 48px;
    min-height: 0;
  }

  .copy {
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: center;
    gap: 24px;
    min-width: 0;
  }

  .hero {
    display: flex;
    align-items: center;
    gap: 48px;
  }

  .grid {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
  }

  /* Three role cards a row: up to twelve players still fit the frame in four rows. */
  .cell {
    flex: 0 0 31%;
    min-width: 0;
  }

  .pair {
    flex: 0 0 47%;
    min-width: 0;
  }

  .footer {
    display: flex;
    flex: none;
    align-items: flex-end;
    justify-content: space-between;
  }
</style>
