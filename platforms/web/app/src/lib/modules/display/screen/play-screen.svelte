<script lang="ts">
  import { StageScreen, type Block, type Heading } from "@partyround/game-sdk/screen";
  import type { Seats } from "@partyround/display-model";
  import ChoiceCards from "./choice-cards.svelte";
  import ChoicePills from "./choice-pills.svelte";
  import Deal from "./deal.svelte";
  import FooterRow from "./footer-row.svelte";
  import Grid from "./grid.svelte";
  import HeadingRow from "./heading-row.svelte";
  import People from "./people.svelte";
  import Placard from "./placard.svelte";

  type Play = Extract<StageScreen, { readonly _tag: "Play" }>;
  let { screen, seats, now }: { screen: Play; seats: Seats; now: number } = $props();

  // How far apart the parts stand follows the heading, as the heading's own spacing does.
  const gapOf = (heading: Heading): number => {
    if (heading.prop?.size === "hero") return 32;
    if (heading.prop !== undefined) return 18;
    return 24;
  };
</script>

{#snippet block(part: Block)}
  {#if part._tag === "Choices"}
    {#if part.look === "cards"}
      <ChoiceCards items={part.items} />
    {:else}
      <ChoicePills items={part.items} />
    {/if}
  {:else if part._tag === "Placard"}
    <Placard text={part.text} />
  {:else if part._tag === "Deal"}
    <Deal cards={part.cards} />
  {:else if part._tag === "Grid"}
    <Grid columns={part.columns} standings={part.standings} {seats} />
  {:else}
    <People look={part.look} entries={part.entries} {seats} />
  {/if}
{/snippet}

<!-- A heading, the blocks under it top to bottom, and the footer along the bottom. -->
<div class="stage" style="gap: {gapOf(screen.heading)}px">
  <HeadingRow heading={screen.heading} {now} />
  {#each screen.body as part, index (`${part._tag}-${index}`)}
    {@render block(part)}
  {/each}
  {#if screen.footer !== undefined}
    <FooterRow footer={screen.footer} {seats} />
  {/if}
</div>

<style>
  .stage {
    display: flex;
    flex: 1;
    flex-direction: column;
    height: 100%;
  }
</style>
