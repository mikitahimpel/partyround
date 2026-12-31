<script lang="ts">
  import { reveal } from "@partyround/ui/motion";
  import FeatureCard from "./cards/feature-card.svelte";

  type ProofPoint = {
    readonly value: string;
    readonly label: string;
    readonly image: string;
    readonly webpImage?: string;
  };

  type Props = {
    label: string;
    points: ReadonlyArray<ProofPoint>;
  };

  let { label, points }: Props = $props();
</script>

<!-- Three facts on cards of their own, each with its prop: bare text on the page background
     read as a stray line between the hero and the first section. -->
<section class="proof-strip" aria-label={label} {@attach reveal()}>
  {#each points as point (point.value)}
    <FeatureCard
      image={point.image}
      webpImage={point.webpImage}
      title={point.value}
      layout="inline"
    >
      {point.label}
    </FeatureCard>
  {/each}
</section>

<style>
  .proof-strip {
    display: grid;
    gap: var(--card-gap);
    width: min(100%, var(--public-content-width));
    margin: 0 auto var(--public-section-gap);
    padding-inline: var(--public-gutter);
  }

  @media (min-width: 900px) {
    .proof-strip {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
</style>
