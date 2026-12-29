<script lang="ts">
  import type { Choice } from "@partyround/game-sdk/screen";
  import { answerColor, stageColors } from "@partyround/display-model";
  import FacePill from "../kit/face-pill.svelte";
  import { itemIn } from "../kit/motion";
  import StagePicture from "../kit/stage-picture.svelte";
  import StageText from "../kit/stage-text.svelte";

  const KEY_SIZE = 72;
  const EDGE_WIDTH = 14;
  const CARD_RADIUS = 36;
  // Four answers stand side by side like the mockup; five or six wrap into rows of three.
  const FOUR_ACROSS = 4;
  const ARRIVE_STAGGER_MS = 60;
  const PICTURE_RADIUS = 24;
  const PICTURE_KEY_SIZE = 56;
  // A revealed answer stands out by the others fading, as the pills do.
  const FADED_OPACITY = 0.35;
  const CARD_STYLE =
    "display: flex; flex-direction: column; justify-content: space-between; height: 100%;" +
    " padding: 30px 36px";
  // A picture answer: the picture fills the card and the key and label sit under it.
  const PICTURE_CARD_STYLE =
    "display: flex; flex-direction: column; gap: 16px; height: 100%; padding: 16px 16px 20px";

  let { items }: { items: ReadonlyArray<Choice> } = $props();

  const wraps = $derived(items.length > FOUR_ACROSS);
  const pictures = $derived(items.some((item) => item.picture !== undefined));
</script>

{#snippet key(choice: Choice, size: number)}
  <span
    class="key"
    style="width: {size}px; height: {size}px; background: {answerColor(choice.tone)}"
  >
    <StageText role="label" style="font-weight: 900">{choice.key ?? ""}</StageText>
  </span>
{/snippet}

<!-- The answers as cream game-show cards, each keyed and edged in its own colour; once one is
     chosen or revealed, the rest fade. -->
<div class="grid">
  {#each items as choice, position (choice.id)}
    <div
      class={["cell", { wraps }]}
      style="opacity: {choice.state === 'faded' ? FADED_OPACITY : 1}"
      in:itemIn={position * ARRIVE_STAGGER_MS}
    >
      {#if pictures}
        <FacePill
          edge={answerColor(choice.tone)}
          edgeWidth={EDGE_WIDTH}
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
        <FacePill
          edge={answerColor(choice.tone)}
          edgeWidth={EDGE_WIDTH}
          radius={CARD_RADIUS}
          style={CARD_STYLE}
        >
          {@render key(choice, KEY_SIZE)}
          <StageText role="title" color={stageColors.ink} lines={2}>{choice.label}</StageText>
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
    flex: 1 1 0;
    min-width: 0;
  }

  .wraps {
    flex-basis: 30%;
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
