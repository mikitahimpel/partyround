<script lang="ts">
  import type { Choice } from "@partyround/game-sdk/screen";
  import { answerColor } from "@partyround/display-model";
  import AccentDot from "../kit/accent-dot.svelte";
  import FacePill, { inkOn, type PillFace } from "../kit/face-pill.svelte";
  import { itemIn } from "../kit/motion";
  import StageText from "../kit/stage-text.svelte";

  const PILL_HEIGHT = 96;
  const FADED_OPACITY = 0.35;
  const ARRIVE_STAGGER_MS = 60;

  let { items }: { items: ReadonlyArray<Choice> } = $props();

  const faceOf = (choice: Choice): PillFace => (choice.state === "faded" ? "dark" : "cream");
</script>

<!-- Short answers, three a row; once one is chosen it stands out and the rest fade. -->
<div class="grid">
  {#each items as choice, position (choice.id)}
    <div
      class="cell"
      style="opacity: {choice.state === 'faded' ? FADED_OPACITY : 1}"
      in:itemIn={position * ARRIVE_STAGGER_MS}
    >
      <FacePill
        face={faceOf(choice)}
        style="display: flex; align-items: center; justify-content: center;
          height: {PILL_HEIGHT}px; padding: 0 32px"
      >
        <AccentDot color={answerColor(choice.tone)} />
        <StageText role="title" color={inkOn(faceOf(choice))} lines={1}>{choice.label}</StageText>
      </FacePill>
    </div>
  {/each}
</div>

<style>
  .grid {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
  }

  /* Three a row: six words make two even rows, big enough to read from the sofa. */
  .cell {
    flex: 1 1 31%;
    min-width: 0;
  }
</style>
