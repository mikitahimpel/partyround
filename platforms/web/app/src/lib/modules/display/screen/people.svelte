<script lang="ts">
  import type { Person } from "@partyround/game-sdk/screen";
  import { stageColors, type Seats } from "@partyround/display-model";
  import { itemIn } from "../kit/motion";
  import PersonCard from "./person-card.svelte";
  import PersonPill from "./person-pill.svelte";

  const ARRIVE_STAGGER_MS = 50;

  type Props = { look: "cards" | "pills"; entries: ReadonlyArray<Person>; seats: Seats };
  let { look, entries, seats }: Props = $props();
</script>

<!-- Players' cards or pills in a wrapping grid, arriving one after another. -->
<div class="grid" style="--turn-ring: {stageColors.coral}">
  {#each entries as person, index (person.playerId)}
    <div class={look} in:itemIn={index * ARRIVE_STAGGER_MS}>
      {#if look === "cards"}
        <PersonCard {person} {seats} />
      {:else}
        <PersonPill {person} {seats} />
      {/if}
    </div>
  {/each}
</div>

<style>
  .grid {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
  }

  /* Three cards a row: up to twelve players still fit the frame in four rows. */
  .cards {
    flex: 0 0 31%;
    min-width: 0;
  }

  /* Two pills a row beside the showcase's prop card. */
  .pills {
    flex: 0 0 47%;
    min-width: 0;
  }
</style>
