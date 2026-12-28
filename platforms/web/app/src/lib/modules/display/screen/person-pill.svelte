<script lang="ts">
  import type { Role } from "@partyround/schema";
  import { playerColor, seatName, stageColors, type Seats } from "@partyround/display-model";
  import FacePill, { inkOn, type PillFace } from "../../kit/face-pill.svelte";
  import StageText from "../../kit/stage-text.svelte";

  type Props = { role: Role; seats: Seats; written: boolean };
  let { role, seats, written }: Props = $props();

  const face: PillFace = $derived(written ? "cream" : "dark");
  const target = $derived(seatName(seats, role.createdTo));
</script>

<!-- While roles are written the screen shows who writes for whom, never the role itself. -->
<FacePill
  edge={playerColor(seats, role.createdBy)}
  {face}
  style="display: flex; align-items: center; gap: 16px; height: 84px; padding: 0 28px"
>
  <StageText role="chip" color={inkOn(face)} lines={1} style="flex-shrink: 1">
    {seatName(seats, role.createdBy)}
  </StageText>
  <StageText role="body" color={written ? stageColors.inkMuted : stageColors.textMuted}>
    {written ? `wrote for ${target}` : `writes for ${target}`}
  </StageText>
</FacePill>
