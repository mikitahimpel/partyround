<script lang="ts">
  import { answerColor, stageColors } from "@partyround/display-model";
  import { cluePointsFor, clueSlots } from "@partyround/game-signal-display";
  import FacePill, { inkOn, type PillFace } from "../../kit/face-pill.svelte";
  import { itemIn } from "../../kit/motion";
  import StageText from "../../kit/stage-text.svelte";

  const CANDIDATE_HEIGHT = 96;
  const FADED_OPACITY = 0.35;
  const CLUE_WIDTH = 360;
  const CLUE_HEIGHT = 170;
  // Dealt cards fan out a little, like the website's clue illustration.
  const CLUE_TILT_DEGREES = [-4, 0, 4];
  const ARRIVE_STAGGER_MS = 60;

  type Props = {
    clues: ReadonlyArray<string>;
    words: ReadonlyArray<string>;
    /** Once the round is over the signal stands out and the rest fade. */
    targetIndex?: number;
  };
  let { clues, words, targetIndex }: Props = $props();

  const faceOf = (index: number): PillFace =>
    targetIndex === undefined || index === targetIndex ? "cream" : "dark";
  const fadedAt = (index: number) => targetIndex !== undefined && index !== targetIndex;
</script>

<!-- Clues are dealt one by one, each worth less than the last; empty cards show what is to come. -->
<div class="clues">
  {#each clueSlots as slot (slot)}
    {const clue = $derived(clues[slot])}
    {const dealt = $derived(clue !== undefined)}
    <div
      class={["clue", { dealt }]}
      style="width: {CLUE_WIDTH}px; height: {CLUE_HEIGHT}px;
        transform: rotate({CLUE_TILT_DEGREES[slot] ?? 0}deg);
        background: {dealt ? stageColors.cream : stageColors.card};
        border-color: {dealt ? 'transparent' : stageColors.cardBorder}"
    >
      <div class="clue-top">
        <StageText role="body" color={dealt ? stageColors.inkMuted : stageColors.textFaint}>
          Clue {slot + 1}
        </StageText>
        <span class="badge" style="background: {dealt ? stageColors.coral : stageColors.pillDark}">
          <StageText role="body" color={dealt ? stageColors.text : stageColors.textMuted}>
            +{cluePointsFor(slot)}
          </StageText>
        </span>
      </div>
      <StageText role="title" color={dealt ? stageColors.ink : stageColors.textFaint} lines={1}>
        {clue ?? "···"}
      </StageText>
    </div>
  {/each}
</div>

<!-- The six words in play: three a row, big enough to read from the sofa. -->
<div class="grid">
  {#each words as word, index (word)}
    <div class="cell" style="opacity: {fadedAt(index) ? FADED_OPACITY : 1}"
      in:itemIn={index * ARRIVE_STAGGER_MS}>
      <FacePill
        edge={answerColor(index)}
        face={faceOf(index)}
        style="display: flex; align-items: center; justify-content: center;
          height: {CANDIDATE_HEIGHT}px; padding: 0 32px"
      >
        <StageText role="title" color={inkOn(faceOf(index))} lines={1}>{word}</StageText>
      </FacePill>
    </div>
  {/each}
</div>

<style>
  .clues {
    display: flex;
    justify-content: center;
    gap: 40px;
  }

  .clue {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    box-sizing: border-box;
    padding: 20px 28px;
    border: 2px solid;
    border-radius: 36px;
  }

  .clue-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .badge {
    display: flex;
    align-items: center;
    height: 46px;
    padding: 0 18px;
    border-radius: 23px;
  }

  .grid {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
  }

  .cell {
    flex: 1 1 31%;
    min-width: 0;
  }
</style>
