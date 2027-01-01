<script lang="ts">
  import { clockLabel, secondsUntil, stageColors, TV_QR_SIZE } from "@partyround/display-model";
  import { nativeTokens } from "@partyround/tokens";
  import { HeaderSide, hostOf } from "@partyround/client-display";
  import * as m from "$lib/paraglide/messages";
  import Eyebrow from "../kit/eyebrow.svelte";
  import { materialCss } from "../kit/material";
  import { stageIn } from "../kit/motion";
  import Prop from "../kit/prop.svelte";
  import QrPlate from "../kit/qr-plate.svelte";
  import ScreenFrame from "../kit/screen-frame.svelte";
  import StageText from "../kit/stage-text.svelte";
  import RoomHeader from "./room-header.svelte";

  // A phone beside a TV: the picture says "pair me", and it carries no code a guest could
  // misread as the room's.
  const SCENE_BOX = { width: 560, height: 400 };
  // The screen's code reads as a label, not the room-code display face.
  const CODE_FONT_SIZE = 64;
  const CODE_TRACKING = 6;
  // The room-code field, in canvas pixels (one per tvOS point) like every size on this stage;
  // the site's rem tokens would scale with the browser, not the 1920 canvas.
  const FIELD_HEIGHT = 64;
  const FIELD = {
    gap: 12,
    labelGap: 10,
    inputInset: 20,
    buttonInset: 28,
    rowGap: 40,
  } as const;

  type Props = {
    code: string;
    pairUrl: string;
    expiresAt: number;
    now: number;
    demoUrl: string | null;
    /** The display's own address, where the room-code field leads with `?room=`. */
    liveUrl: string;
  };
  let { code, pairUrl, expiresAt, now, demoUrl, liveUrl }: Props = $props();

  const host = $derived(hostOf(pairUrl));
  const pairingHeader = {
    left: HeaderSide.Brand(),
    right: HeaderSide.Label({ label: m.display_surface_label(), dot: "game" }),
  };
</script>

<!--
  Pairing speaks to the host. Guests read a big pairing code as the room's and tried to join with
  it, so the QR leads, and the screen's code sits small beside it, marked as the host's.
-->
<ScreenFrame>
  {#snippet header()}
    <RoomHeader header={pairingHeader} />
  {/snippet}
  <div class="layout" in:stageIn>
    <div class="scan">
      <Eyebrow label={m.display_pairing_eyebrow()} dot={stageColors.live} />
      <StageText role="headline" lines={2}>{m.display_pairing_headline()}</StageText>
      <StageText role="lead" color={stageColors.textMuted}>
        {m.display_pairing_lead({ host })}
      </StageText>
      <div class="scan-row" style="gap: {FIELD.rowGap}px">
        <QrPlate value={pairUrl} size={TV_QR_SIZE} label={m.display_pairing_qr_label()} />
          <!-- The other way onto this screen: a room's own code, shown read only, no pairing. -->
          <form
            class="room-code"
            method="get"
            action={liveUrl}
            style="gap: {FIELD.labelGap}px"
          >
            <label for="display-room-code">
              <StageText role="body" color={stageColors.text}>{m.display_room_code_label()}</StageText>
            </label>
            <div class="room-code__row" style="gap: {FIELD.gap}px">
              <input
                id="display-room-code"
                name="room"
                autocomplete="off"
                autocapitalize="characters"
                spellcheck="false"
                maxlength="16"
                placeholder="ABCD"
                style="background: {stageColors.well}; color: {stageColors.text};
                  border-radius: {nativeTokens.radius.field}px; height: {FIELD_HEIGHT}px;
                  padding: 0 {FIELD.inputInset}px"
              />
              <button
                type="submit"
                style="background: {stageColors.cream}; color: {stageColors.ink};
                  border-radius: {nativeTokens.radius.capsule}px;
                  box-shadow: {materialCss('face')}; height: {FIELD_HEIGHT}px;
                  padding: 0 {FIELD.buttonInset}px"
              >
                {m.display_room_code_submit()}
              </button>
            </div>
          </form>
      </div>
    </div>
    <div class="side">
      <Prop name="phone-tv" box={SCENE_BOX} />
      <div
        class="code-panel"
        style="background: {stageColors.cardRaised}; box-shadow: {materialCss('surface')};
          border-radius: {nativeTokens.radius.surface}px"
      >
        <Eyebrow label={m.display_pairing_code_title()} dot={stageColors.textFaint} />
        <StageText role="lead">{m.display_pairing_code_note()}</StageText>
        <StageText
          role="label"
          mono
          lines={1}
          style="font-size: {CODE_FONT_SIZE}px; line-height: {CODE_FONT_SIZE * 1.1}px;
            font-weight: 700; letter-spacing: {CODE_TRACKING}px"
        >
          <span aria-label={m.display_pairing_code_aria({ code })}>{code}</span>
        </StageText>
        <StageText role="body" color={stageColors.textMuted}>
          {m.display_pairing_manual({ host })}
        </StageText>
        <StageText role="body" color={stageColors.textMuted}>
          {m.display_pairing_expires_in({ time: clockLabel(secondsUntil(expiresAt, now)) })}
        </StageText>
        {#if demoUrl !== null}
          <a class="demo" href={demoUrl} style="color: {stageColors.textMuted}">
            <StageText role="body" inline color={stageColors.textMuted}>
              {m.display_pairing_demo()}
            </StageText>
          </a>
        {/if}
      </div>
    </div>
  </div>
</ScreenFrame>

<style>
  .layout {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 60px;
    height: 100%;
  }

  .scan {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 24px;
      min-width: 0;
  }

  .side {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
    flex-shrink: 0;
    width: min(100%, 700px);
  }

  .code-panel {
    display: flex;
    flex-direction: column;
    gap: 12px;
    box-sizing: border-box;
    width: 100%;
    padding: 32px;
  }

  .scan-row {
    display: flex;
    align-items: center;
  }

  /* Beside the QR, as the other way onto this screen: a room's own code, read only. */
  .room-code {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  .room-code__row {
    display: flex;
  }

  .room-code input {
    flex: 1;
    min-width: 0;
    border: 0;
    font: 700 32px / 1 ui-monospace, monospace;
    letter-spacing: 4px;
    text-transform: uppercase;
  }

  .room-code button {
    border: 0;
    font: 700 28px / 1 system-ui, sans-serif;
    cursor: pointer;
  }

  .demo {
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 6px;
  }
</style>
