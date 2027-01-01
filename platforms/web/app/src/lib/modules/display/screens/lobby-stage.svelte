<script lang="ts">
  import {
    fitCodeSize,
    LOBBY_CODE_WIDTH,
    playerColor,
    stageColors,
    type Seats,
  } from "@partyround/display-model";
  import {
    hostOf,
    playerSeatsOf,
    SeatSlot,
    seatSlotsOf,
    type RoomCard,
  } from "@partyround/client-display";
  import type { UiLocale } from "@partyround/schema";
  import Eyebrow from "../kit/eyebrow.svelte";
  import HeroCard from "../kit/hero-card.svelte";
  import { itemIn } from "../kit/motion";
  import QrPlate from "../kit/qr-plate.svelte";
  import SeatChip from "../kit/seat-chip.svelte";
  import StageText from "../kit/stage-text.svelte";
  import * as m from "$lib/paraglide/messages";

  const QR_SIZE = 220;
  const CODE_FONT_SIZE = 168;
  const CODE_TRACKING = 6;
  const BADGE_COUNT_SIZE = 56;

  let { room, seats, locale }: { room: RoomCard; seats: Seats; locale: UiLocale } = $props();

  // The screen speaks the room's language, which may differ from the page's.
  const inRoom = $derived({ locale });
  const players = $derived(playerSeatsOf(seats, room.hostPresents));
  const slots = $derived(seatSlotsOf(players, room.seatLimit));
  // A six-letter room code shrinks to stay on one line beside the QR code.
  const codeSize = $derived(
    fitCodeSize({
      code: room.code,
      width: LOBBY_CODE_WIDTH,
      size: CODE_FONT_SIZE,
      tracking: CODE_TRACKING,
    }),
  );
  const slotKey = (slot: SeatSlot, index: number) =>
    slot._tag === "Taken" ? slot.seat.playerId : `slot-${index}`;

  // A name this short keeps its whole chip; a longer one gives way first, with an ellipsis.
  const SHORT_NAME = 10;
  const slotLabelLength = (slot: SeatSlot) => (slot._tag === "Taken" ? slot.seat.name.length : 0);
</script>

{#snippet seatsTaken()}
  <div
    class="badge"
    style="background: {stageColors.cardSunken}"
  >
    <StageText role="eyebrow" color={stageColors.textMuted}>
      {m.display_lobby_seats_taken({}, inRoom)}
    </StageText>
    <StageText
      role="title"
      style="font-size: {BADGE_COUNT_SIZE}px; line-height: {BADGE_COUNT_SIZE * 1.1}px"
    >
      {players.length}
      <StageText role="title" inline color={stageColors.textFaint}>/ {room.seatLimit}</StageText>
    </StageText>
  </div>
{/snippet}

<!-- Before the game the whole screen is an invitation: the code, a QR code and who is in. -->
<div class="stage">
  <div class="top">
    <div class="copy">
      <Eyebrow label={m.display_lobby_live({}, inRoom)} dot={stageColors.live} />
      <StageText role="headline" style="white-space: pre-line">{m.display_lobby_headline({}, inRoom)}</StageText>
      <div class="join">
        <div class="code-column">
          <StageText role="body" color={stageColors.textMuted}>
            {m.display_lobby_code_at({ host: hostOf(room.joinUrl) }, inRoom)}
          </StageText>
          <StageText
            role="hero"
            mono
            lines={1}
            style="font-size: {codeSize}px; line-height: {codeSize}px;
              font-weight: 700; letter-spacing: {CODE_TRACKING}px"
          >
            {room.code}
          </StageText>
        </div>
        <QrPlate value={room.joinUrl} size={QR_SIZE} label={m.display_lobby_qr_label({ code: room.code }, inRoom)} />
      </div>
    </div>
    <HeroCard prop="game-room-hero" badge={seatsTaken} />
  </div>
  <div class="seats">
    {#each slots as slot, index (slotKey(slot, index))}
      <div class={["seat", { long: slotLabelLength(slot) > SHORT_NAME }]} in:itemIn>
        {#if slot._tag === "Taken"}
          <SeatChip
            label={slot.seat.name}
            color={playerColor(seats, slot.seat.playerId)}
            away={slot.seat.presence === "offline"}
          />
        {:else if slot._tag === "Open"}
          <SeatChip label={m.display_lobby_open_seat({}, inRoom)} />
        {:else}
          <SeatChip label={m.display_lobby_more({ count: slot.count }, inRoom)} />
        {/if}
      </div>
    {/each}
    <StageText role="body" color={stageColors.textMuted} style="margin-left: auto">
      {m.display_lobby_host_starts({}, inRoom)}
    </StageText>
  </div>
</div>

<style>
  .stage {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 36px;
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
    gap: 28px;
    min-width: 0;
  }

  .join {
    display: flex;
    align-items: center;
    gap: 40px;
    margin-top: 12px;
  }

  .code-column {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .badge {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 22px 28px;
    border-radius: 24px;
  }

  .seats {
    display: flex;
    flex: none;
    align-items: center;
    gap: 18px;
  }

  .seat {
    flex: none;
  }

  .long {
    flex: 0 1 auto;
    min-width: 0;
  }
</style>
