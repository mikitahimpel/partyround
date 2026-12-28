<script lang="ts">
  import type { PublicQuizQuestion } from "@partyround/schema";
  import { answerColor, stageColors } from "@partyround/display-model";
  import { hasPictureOptions, optionKey } from "@partyround/game-quiz-display";
  import FacePill from "../../kit/face-pill.svelte";
  import { itemIn } from "../../kit/motion";
  import StagePicture from "../../kit/stage-picture.svelte";
  import StageText from "../../kit/stage-text.svelte";

  const KEY_SIZE = 72;
  const EDGE_WIDTH = 14;
  const CARD_RADIUS = 36;
  // Four answers stand side by side like the mockup; five or six wrap into rows of three.
  const FOUR_ACROSS = 4;
  const LABEL_STAGGER_MS = 60;
  const PICTURE_RADIUS = 24;
  const PICTURE_KEY_SIZE = 56;
  const CARD_STYLE =
    "display: flex; flex-direction: column; justify-content: space-between; height: 100%;" +
    " padding: 30px 36px";

  let { question }: { question: PublicQuizQuestion } = $props();

  const wraps = $derived(question.options.length > FOUR_ACROSS);
  const pictures = $derived(hasPictureOptions(question));
  // A picture answer: the picture fills the card and the key and label sit under it.
  const PICTURE_CARD_STYLE =
    "display: flex; flex-direction: column; gap: 16px; height: 100%; padding: 16px 16px 20px";
</script>

<!-- The answers as cream game-show cards, each keyed and edged in its own colour. -->
{#if question.options.length === 0}
  <FacePill
    edge={stageColors.gold}
    edgeWidth={EDGE_WIDTH}
    radius={CARD_RADIUS}
    style="display: flex; flex: 1; align-items: center; justify-content: center"
  >
    <StageText role="title" color={stageColors.ink}>Type your answer on your phone</StageText>
  </FacePill>
{:else}
  <div class="grid">
    {#each question.options as option, position (option.id)}
      <div class={["cell", { wraps }]} in:itemIn={position * LABEL_STAGGER_MS}>
        {#if pictures}
          <FacePill
            edge={answerColor(position)}
            edgeWidth={EDGE_WIDTH}
            radius={CARD_RADIUS}
            style={PICTURE_CARD_STYLE}
          >
            {#if option.image !== undefined}
              <StagePicture image={option.image} radius={PICTURE_RADIUS} />
            {/if}
            <div class="caption">
              <span
                class="key"
                style="width: {PICTURE_KEY_SIZE}px; height: {PICTURE_KEY_SIZE}px;
                  background: {answerColor(position)}"
              >
                <StageText role="label" style="font-weight: 900">{optionKey(position)}</StageText>
              </span>
              <StageText role="title" color={stageColors.ink} lines={1} style="flex: 1">
                {option.label}
              </StageText>
            </div>
          </FacePill>
        {:else}
          <FacePill
            edge={answerColor(position)}
            edgeWidth={EDGE_WIDTH}
            radius={CARD_RADIUS}
            style={CARD_STYLE}
          >
            <span
              class="key"
              style="width: {KEY_SIZE}px; height: {KEY_SIZE}px; background: {answerColor(position)}"
            >
              <StageText role="label" style="font-weight: 900">{optionKey(position)}</StageText>
            </span>
            <StageText role="title" color={stageColors.ink} lines={2}>{option.label}</StageText>
          </FacePill>
        {/if}
      </div>
    {/each}
  </div>
{/if}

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
