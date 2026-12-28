<script lang="ts">
  import type { Role } from "@partyround/schema";
  import { playerColor, seatName, type Seats } from "@partyround/display-model";
  import FacePill, { inkOn, type PillFace } from "../../kit/face-pill.svelte";
  import StagePicture from "../../kit/stage-picture.svelte";
  import StageText from "../../kit/stage-text.svelte";

  const CARD_RADIUS = 32;
  const TURN_RING = 4;
  const HIDDEN_NAME = "?";
  const PORTRAIT = { width: 148, height: 111 };
  const PORTRAIT_RADIUS = 20;

  type Props = { role: Role; seats: Seats; isTurn: boolean };
  let { role, seats, isTurn }: Props = $props();

  const face: PillFace = $derived(role.name === null ? "dark" : "cream");
  const ink = $derived(inkOn(face));
  const color = $derived(playerColor(seats, role.createdTo));
</script>

<!-- A player's secret role: cream once it is known, dark with a "?" while it is hidden. The
  server sends a portrait only with a name the room may see, so it never gives a role away. -->
<div
  class={["ring", { turn: isTurn }]}
  style="border-radius: {CARD_RADIUS + TURN_RING * 2}px; border-width: {TURN_RING}px;
    padding: {TURN_RING}px"
>
  <FacePill
    edge={color}
    {face}
    radius={CARD_RADIUS}
    style="display: flex; align-items: center; gap: 20px; padding: 22px 28px"
  >
    {#if role.image !== undefined}
      <StagePicture
        image={role.image}
        size={PORTRAIT}
        radius={PORTRAIT_RADIUS}
        style="margin-left: -12px"
      />
    {/if}
    <div class="copy">
      <div class="holder">
        <span class="dot" style="background: {color}"></span>
        <StageText role="body" color={ink} lines={1}>{seatName(seats, role.createdTo)}</StageText>
      </div>
      <StageText role="label" color={ink} lines={1}>{role.name ?? HIDDEN_NAME}</StageText>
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
