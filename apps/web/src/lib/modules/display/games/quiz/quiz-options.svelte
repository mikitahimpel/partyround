<script lang="ts">
  import type { PublicQuizQuestion } from "@partyround/schema";
  import { answerColor, stageColors } from "@partyround/display-model";
  import { optionKey } from "@partyround/game-quiz-display";
  import FacePill from "../../kit/face-pill.svelte";
  import { itemIn } from "../../kit/motion";
  import StageText from "../../kit/stage-text.svelte";

  const KEY_SIZE = 72;
  const EDGE_WIDTH = 14;
  const CARD_RADIUS = 36;
  // Four answers stand side by side like the mockup; five or six wrap into rows of three.
  const FOUR_ACROSS = 4;
  const LABEL_STAGGER_MS = 60;
  const CARD_STYLE =
    "display: flex; flex-direction: column; justify-content: space-between; height: 100%;" +
    " padding: 30px 36px";

  let { question }: { question: PublicQuizQuestion } = $props();

  const wraps = $derived(question.options.length > FOUR_ACROSS);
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

  .key {
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
  }
</style>
