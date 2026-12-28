<script lang="ts">
  import {
    clockLabel,
    fitCodeSize,
    heroFaceWidth,
    secondsUntil,
    stageColors,
  } from "@partyround/display-model";
  import { HeaderSide, hostOf } from "@partyround/client-display";
  import * as m from "$lib/paraglide/messages";
  import Eyebrow from "../kit/eyebrow.svelte";
  import HeroCard from "../kit/hero-card.svelte";
  import { stageIn } from "../kit/motion";
  import QrPlate from "../kit/qr-plate.svelte";
  import ScreenFrame from "../kit/screen-frame.svelte";
  import StageText from "../kit/stage-text.svelte";
  import RoomHeader from "./room-header.svelte";

  const QR_SIZE = 220;
  // The code fills about half the tile's screen height, like a label on a real tile.
  const CODE_FONT_SIZE = 150;
  // Wide tracking keeps similar glyphs (8/B, 0/O) apart when read from the sofa.
  const CODE_TRACKING = 8;

  type Props = { code: string; pairUrl: string; expiresAt: number; now: number; demoUrl: string | null };
  let { code, pairUrl, expiresAt, now, demoUrl }: Props = $props();

  // A longer pairing code shrinks to stay on the tile's face.
  const codeSize = $derived(
    fitCodeSize({
      code,
      width: heroFaceWidth("invite-code-tile"),
      size: CODE_FONT_SIZE,
      tracking: CODE_TRACKING,
    }),
  );

  const pairingHeader = {
    left: HeaderSide.Brand(),
    right: HeaderSide.Label({ label: m.display_surface_label(), dot: "game" }),
  };
</script>

{#snippet pairingCode()}
  <StageText
    role="hero"
    mono
    color={stageColors.ink}
    lines={1}
    style="font-size: {codeSize}px; line-height: {codeSize}px; font-weight: 700;
      letter-spacing: {CODE_TRACKING}px"
  >
    <span aria-label={m.display_pairing_code_aria({ code })}>{code}</span>
  </StageText>
{/snippet}

<ScreenFrame>
  {#snippet header()}
    <RoomHeader header={pairingHeader} />
  {/snippet}
  <div class="layout" in:stageIn>
    <div class="copy">
      <Eyebrow label={m.display_pairing_eyebrow()} dot={stageColors.live} />
      <!-- One line of markup: pre-line keeps the message's own break and nothing else. -->
      <StageText role="headline" style="white-space: pre-line"
        >{m.display_pairing_headline()}</StageText
      >
      <StageText role="lead" color={stageColors.textMuted}>
        {m.display_pairing_lead({ host: hostOf(pairUrl) })}
      </StageText>
      <div class="scan">
        <QrPlate value={pairUrl} size={QR_SIZE} label={m.display_pairing_qr_label()} />
        <div class="notes">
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
    <HeroCard prop="invite-code-tile" face={pairingCode} />
  </div>
</ScreenFrame>

<style>
  .layout {
    display: flex;
    flex: 1;
    gap: 48px;
    height: 100%;
  }

  .copy {
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: center;
    gap: 28px;
  }

  .scan {
    display: flex;
    align-items: center;
    gap: 40px;
    margin-top: 12px;
  }

  .notes {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .demo {
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 6px;
  }
</style>
