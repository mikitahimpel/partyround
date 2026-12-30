<script lang="ts">
  import type { Person } from "@partyround/game-sdk/screen";
  import { playerColor, seatName, stageColors, type Seats } from "@partyround/display-model";
  import AccentDot from "../kit/accent-dot.svelte";
  import FacePill, { inkOn, type PillFace } from "../kit/face-pill.svelte";
  import StageText from "../kit/stage-text.svelte";

  let { person, seats }: { person: Person; seats: Seats } = $props();

  const face: PillFace = $derived(person.highlight ? "cream" : "dark");
</script>

<!-- A player and a note about them, cream once they are done. -->
<FacePill
  {face}
  style="display: flex; align-items: center; gap: 16px; height: 84px; padding: 0 28px"
>
  <AccentDot color={playerColor(seats, person.playerId)} />
  <StageText role="chip" color={inkOn(face)} lines={1} style="flex-shrink: 1">
    {seatName(seats, person.playerId)}
  </StageText>
  <StageText role="body" color={person.highlight ? stageColors.inkMuted : stageColors.textMuted}>
    {person.text ?? ""}
  </StageText>
</FacePill>
