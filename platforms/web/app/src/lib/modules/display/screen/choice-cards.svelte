<script lang="ts">
  import type { Choice } from "@partyround/game-sdk/screen";
  import {
    answerColor,
    fitChoices,
    stageColors,
    stageType,
    tvSafeArea,
  } from "@partyround/display-model";
  import FacePill from "../kit/face-pill.svelte";
  import { itemIn } from "../kit/motion";
  import StagePicture from "../kit/stage-picture.svelte";
  import StageText from "../kit/stage-text.svelte";

  const KEY_SIZE = 72;
  const CARD_RADIUS = 36;
  const CARD_GAP = 24;
  const CARD_PADDING = 36;
  // The stage between the safe-area sides of the 1920 canvas, as on the Apple TV.
  const STAGE_WIDTH = 1920 - tvSafeArea.horizontal * 2;
  const ARRIVE_STAGGER_MS = 60;
  const PICTURE_RADIUS = 24;
  const PICTURE_KEY_SIZE = 56;
  // A revealed answer stands out by the others fading, as the pills do.
  const FADED_OPACITY = 0.35;
  // Every label starts at the same place, right under its key; in two rows, beside it.
  const CARD_STYLE =
    "display: flex; flex-direction: column; gap: 16px; height: 100%; padding: 30px 36px";
  const ROW_CARD_STYLE =
    "display: flex; align-items: center; gap: 28px; height: 100%; padding: 24px 36px";
  // A picture answer: the picture fills the card and the key and label sit under it.
  const PICTURE_CARD_STYLE =
    "display: flex; flex-direction: column; gap: 16px; height: 100%; padding: 16px 16px 20px";

  let { items }: { items: ReadonlyArray<Choice> } = $props();

  const pictures = $derived(items.some((item) => item.picture !== undefined));
  // One size for every answer, the largest that keeps the longest word whole, and as many
  // columns as keep it large (fitChoices, shared with the Apple TV). Words never break.
  const fit = $derived(
    fitChoices({
      labels: items.map((item) => item.label),
      width: STAGE_WIDTH,
      gap: CARD_GAP,
      padding: CARD_PADDING,
      size: stageType.title.fontSize,
    }),
  );
  const rows = $derived(!pictures && fit.columns < items.length && fit.columns <= 2);
  const basis = $derived(
    `calc((100% - ${CARD_GAP * (fit.columns - 1)}px) / ${fit.columns})`,
  );
</script>

{#snippet key(choice: Choice, size: number)}
  <span
    class="key"
    style="width: {size}px; height: {size}px; background: {answerColor(choice.tone)}"
  >
    <StageText role="label" style="font-weight: 900">{choice.key ?? ""}</StageText>
  </span>
{/snippet}

<!-- The answers as cream game-show cards, each keyed in its own colour; once one is
     chosen or revealed, the rest fade. -->
<div class="grid">
  {#each items as choice, position (choice.id)}
    <div
      class="cell"
      style="opacity: {choice.state === 'faded' ? FADED_OPACITY : 1}; flex: 0 0 {basis}"
      in:itemIn={position * ARRIVE_STAGGER_MS}
    >
      {#if pictures}
        <FacePill
          radius={CARD_RADIUS}
          style={PICTURE_CARD_STYLE}
        >
          {#if choice.picture !== undefined}
            <StagePicture image={choice.picture} radius={PICTURE_RADIUS} />
          {/if}
          <div class="caption">
            {@render key(choice, PICTURE_KEY_SIZE)}
            <StageText role="title" color={stageColors.ink} lines={1} style="flex: 1">
              {choice.label}
            </StageText>
          </div>
        </FacePill>
      {:else}
        <FacePill radius={CARD_RADIUS} style={rows ? ROW_CARD_STYLE : CARD_STYLE}>
          {@render key(choice, KEY_SIZE)}
          <StageText
            role="title"
            color={stageColors.ink}
            lines={3}
            style="font-size: {fit.fontSize}px; line-height: {Math.round(fit.fontSize * 1.1)}px;
              overflow-wrap: normal; word-break: keep-all; hyphens: none"
          >
            {choice.label}
          </StageText>
        </FacePill>
      {/if}
    </div>
  {/each}
</div>

<style>
  .grid {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    gap: 24px;
    min-height: 0;
  }

  .cell {
    min-width: 0;
  }

  .caption {
    display: flex;
    flex: none;
    align-items: center;
    gap: 16px;
    padding: 0 8px;
  }

  .key {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
  }
</style>
