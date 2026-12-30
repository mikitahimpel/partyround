<script lang="ts">
  import { stageColors, stageMarkSize } from "@partyround/display-model";
  import { Mark } from "$lib/components/mark";
  import { HeaderSide, type DotTone, type RoomHeaderModel } from "@partyround/client-display";
  import Eyebrow from "../kit/eyebrow.svelte";
  import StageText from "../kit/stage-text.svelte";

  const dotColors: Readonly<Record<DotTone, string>> = {
    game: stageColors.coral,
    live: stageColors.live,
    warning: stageColors.warning,
    danger: stageColors.danger,
  };

  let { header }: { header: RoomHeaderModel } = $props();
</script>

{#snippet side(model: HeaderSide)}
  {#if model._tag === "Brand"}
    <div class="brand">
      <Mark name="partyround" size="{stageMarkSize.brand}px" />
      <StageText role="brand">PartyRound</StageText>
    </div>
  {:else if model._tag === "Label"}
    <Eyebrow label={model.label} dot={dotColors[model.dot]} />
  {:else if model._tag === "Game"}
    <Eyebrow label={model.label} mark={model.mode} />
  {:else if model._tag === "Join"}
    <StageText role="caption" color={stageColors.textMuted}>
      {model.label}
      <StageText role="caption" mono inline color={stageColors.text} style="font-weight: 700">
        {model.code}
      </StageText>
    </StageText>
  {:else}
    <StageText role="caption" color={stageColors.textMuted}>{model.text}</StageText>
  {/if}
{/snippet}

<header class="header">
  {@render side(header.left)}
  {@render side(header.right)}
</header>

<style>
  .header {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 12px;
  }
</style>
