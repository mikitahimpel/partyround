<script lang="ts">
  import { HeaderSide } from "@partyround/client-display";
  import { stageColors } from "@partyround/display-model";
  import * as m from "$lib/paraglide/messages";
  import Eyebrow from "../kit/eyebrow.svelte";
  import { stageIn } from "../kit/motion";
  import RoomCodeForm from "../kit/room-code-form.svelte";
  import ScreenFrame from "../kit/screen-frame.svelte";
  import StageText from "../kit/stage-text.svelte";
  import RoomHeader from "./room-header.svelte";

  // Canvas pixels, as every size on this stage.
  const GAP = 28;
  const FORM_WIDTH = 760;

  type Props = { code: string; liveUrl: string };
  let { code, liveUrl }: Props = $props();

  const missingHeader = {
    left: HeaderSide.Brand(),
    right: HeaderSide.Label({ label: m.display_surface_label(), dot: "game" }),
  };
</script>

<!-- A code typed on this screen that finds no room: not "the room is closed", which reads as a
     room that was there, but "no room has this code", and the field again to correct it. -->
<ScreenFrame>
  {#snippet header()}
    <RoomHeader header={missingHeader} />
  {/snippet}
  <div class="missing" style="gap: {GAP}px" in:stageIn>
    <Eyebrow label={m.display_room_code_missing_eyebrow()} dot={stageColors.warning} />
    <StageText role="headline" style="text-wrap: balance">
      {m.display_room_code_missing_title({ code })}
    </StageText>
    <StageText role="lead" color={stageColors.textMuted}>
      {m.display_room_code_missing_body()}
    </StageText>
    <!-- The form grows to fill the pairing row; here a plain block holds it to one width. -->
    <div style="width: {FORM_WIDTH}px">
      <RoomCodeForm
        {liveUrl}
        {code}
        label={m.display_room_code_label()}
        submit={m.display_room_code_retry()}
      />
    </div>
  </div>
</ScreenFrame>

<style>
  .missing {
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: center;
    max-width: 1100px;
    height: 100%;
  }
</style>
