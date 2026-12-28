<script lang="ts">
  import type { Person } from "@partyround/game-sdk/screen";
  import { playerColor, seatName, type Seats } from "@partyround/display-model";
  import FacePill, { inkOn, type PillFace } from "../kit/face-pill.svelte";
  import StagePicture from "../kit/stage-picture.svelte";
  import StageText from "../kit/stage-text.svelte";

  const CARD_RADIUS = 32;
  const TURN_RING = 4;
  const HIDDEN_SECRET = "?";
  const PORTRAIT = { width: 148, height: 111 };
  const PORTRAIT_RADIUS = 20;

  let { person, seats }: { person: Person; seats: Seats } = $props();

  const face: PillFace = $derived(person.text === undefined ? "dark" : "cream");
  const ink = $derived(inkOn(face));
  const color = $derived(playerColor(seats, person.playerId));
</script>

<!-- A player's secret: cream once it is known, dark with a "?" while hidden, ringed on turn. -->
<div
  class={["ring", { turn: person.highlight }]}
  style="border-radius: {CARD_RADIUS + TURN_RING * 2}px; border-width: {TURN_RING}px;
    padding: {TURN_RING}px"
>
  <FacePill
    edge={color}
    {face}
    radius={CARD_RADIUS}
    style="display: flex; align-items: center; gap: 20px; padding: 22px 28px"
  >
    {#if person.picture !== undefined}
      <StagePicture
        image={person.picture}
        size={PORTRAIT}
        radius={PORTRAIT_RADIUS}
        style="margin-left: -12px"
      />
    {/if}
    <div class="copy">
      <div class="holder">
        <span class="dot" style="background: {color}"></span>
        <StageText role="body" color={ink} lines={1}>
          {seatName(seats, person.playerId)}
        </StageText>
      </div>
      <StageText role="label" color={ink} lines={1}>{person.text ?? HIDDEN_SECRET}</StageText>
    </div>
  </FacePill>
</div>

<style>
  .ring {
    border-style: solid;
    border-color: transparent;
  }

  .turn {
    border-color: var(--turn-ring, #e2643f);
  }

  .copy {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .holder {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .dot {
    flex: none;
    width: 24px;
    height: 24px;
    border-radius: 50%;
  }
</style>
