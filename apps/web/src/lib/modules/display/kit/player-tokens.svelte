<script lang="ts" module>
  export interface TokenEntry {
    readonly id: string;
    readonly name: string;
    readonly color: string;
    /** Lit once the player has done what the stage waits for (answered, written, locked in). */
    readonly lit: boolean;
  }
</script>

<script lang="ts">
  import { fitProp, TOKEN_GAP, tokenWidthFor } from "@partyround/display-model";
  import { itemIn } from "./motion";
  import Prop from "./prop.svelte";
  import StageText from "./stage-text.svelte";

  const UNLIT_OPACITY = 0.35;

  type Props = { entries: ReadonlyArray<TokenEntry>; rowWidth: number };
  let { entries, rowWidth }: Props = $props();

  const width = $derived(tokenWidthFor(entries.length, rowWidth));
  const box = $derived(fitProp("player-name-token", { width, height: width }));
</script>

<!-- One token per player, lit as each one acts: the room's progress at a glance. The name sits
  under the token in the player's colour: the plate on the prop is too small to read. -->
<div class="row" style="gap: {TOKEN_GAP}px">
  {#each entries as entry (entry.id)}
    <div
      class="token"
      style="width: {width}px; opacity: {entry.lit ? 1 : UNLIT_OPACITY}"
      in:itemIn
    >
      <Prop name="player-name-token" {box} />
      <StageText role="chip" color={entry.color} lines={1}>{entry.name}</StageText>
    </div>
  {/each}
</div>

<style>
  .row {
    display: flex;
    align-items: flex-end;
  }

  .token {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    transition: opacity 350ms cubic-bezier(0.2, 0, 0, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    .token {
      transition: none;
    }
  }
</style>
