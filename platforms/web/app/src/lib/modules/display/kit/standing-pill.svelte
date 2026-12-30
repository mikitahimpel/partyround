<script lang="ts">
  import { PODIUM_LAST_RANK } from "@partyround/game-sdk";
  import { stageColors, totalPoints, type RankedRow } from "@partyround/display-model";
  import AccentDot from "./accent-dot.svelte";
  import FacePill, { inkOn, type PillFace } from "./face-pill.svelte";
  import StageText from "./stage-text.svelte";

  const DEFAULT_PILL_HEIGHT = 96;
  const OTHER_RANK_OPACITY = 0.6;

  type Props = { row: RankedRow; height?: number };
  let { row, height = DEFAULT_PILL_HEIGHT }: Props = $props();

  const face: PillFace = $derived(row.rank <= PODIUM_LAST_RANK ? "cream" : "dark");
  const ink = $derived(inkOn(face));
  const isWinner = $derived(row.rank === 1);
</script>

<!-- One player's place: rank, their colour, name and score on a pill. -->
<FacePill
  {face}
  radius={height / 2}
  style="display: flex; align-items: center; gap: 18px; padding: 0 28px; height: {height}px"
>
  <StageText
    role="label"
    color={isWinner ? stageColors.gold : ink}
    style="width: 40px; font-weight: 900; opacity: {isWinner ? 1 : OTHER_RANK_OPACITY}"
  >
    {row.rank}
  </StageText>
  <AccentDot color={row.color} />
  <StageText role="label" color={ink} lines={1} style="flex: 1">{row.name}</StageText>
  <StageText role="label" color={ink} style="font-weight: 900">
    {totalPoints(row.score)}
  </StageText>
</FacePill>
