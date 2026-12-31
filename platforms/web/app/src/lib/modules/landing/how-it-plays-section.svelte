<script lang="ts">
  import { PublicSection } from "$lib/components/layout";
  import type { HowItPlaysStep } from "./landing-cards";
  import FeatureCard from "./cards/feature-card.svelte";
  import SectionHeading from "./section-heading.svelte";

  type Props = {
    kicker: string;
    title?: string;
    steps: ReadonlyArray<HowItPlaysStep>;
  };

  let { kicker, title, steps }: Props = $props();
</script>

<PublicSection class="how-it-plays" labelledby={title ? "how-it-plays-title" : undefined}>
  <SectionHeading id="how-it-plays-title" {kicker} {title} />
  <ol class="how-it-plays__grid">
    {#each steps as step (step.title)}
      <li>
        <FeatureCard
          prop={step.prop}
          title={step.title}
          layout="stack"
        >
          {step.copy}
        </FeatureCard>
      </li>
    {/each}
  </ol>
</PublicSection>

<style>
  :global(.how-it-plays) {
    display: grid;
    gap: var(--space-8);
    margin-bottom: var(--public-section-gap);
  }

  .how-it-plays__grid {
    display: grid;
    gap: var(--space-4);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* The card fills its cell, so cards in a row share one height. */
  .how-it-plays__grid > li {
    display: grid;
  }

  @media (min-width: 768px) {
    .how-it-plays__grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
</style>
