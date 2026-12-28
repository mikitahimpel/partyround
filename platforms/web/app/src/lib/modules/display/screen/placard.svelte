<script lang="ts">
  import { stageColors } from "@partyround/display-model";
  import FacePill from "../kit/face-pill.svelte";
  import StageText from "../kit/stage-text.svelte";

  const EDGE_WIDTH = 14;
  const CARD_RADIUS = 36;

  let { text }: { text: string } = $props();
</script>

<!-- One wide card in place of answers, like "Type your answer on your phone". -->
<FacePill
  edge={stageColors.gold}
  edgeWidth={EDGE_WIDTH}
  radius={CARD_RADIUS}
  style="display: flex; flex: 1; align-items: center; justify-content: center"
>
  <StageText role="title" color={stageColors.ink}>{text}</StageText>
</FacePill>
