<script lang="ts">
  import type { Snippet } from "svelte";
  import { PublicSection } from "$lib/components/layout";
  import FaqCard from "./cards/faq-card.svelte";
  import SectionHeading from "./section-heading.svelte";

  type FaqItem = {
    readonly question: string;
    readonly answer: string;
  };

  type Props = {
    kicker: string;
    title?: string;
    copy?: Snippet;
    items: ReadonlyArray<FaqItem>;
  };

  let { kicker, title, copy, items }: Props = $props();
</script>

<PublicSection class="faq-section" labelledby={title ? "faq-title" : undefined}>
  <SectionHeading id="faq-title" {kicker} {title} {copy} />
  <div class="faq-section__list">
    {#each items as item (item.question)}
      <FaqCard question={item.question}>
        <p>{item.answer}</p>
      </FaqCard>
    {/each}
  </div>
</PublicSection>

<style>
  :global(.faq-section) {
    display: grid;
    gap: var(--space-8);
    margin-bottom: var(--public-section-gap);
  }

  /* One column under the heading, as wide as the sections above it: beside the heading, the
     list left an empty column under it, and at a reading width it stopped short of them. */
  .faq-section__list {
    display: grid;
    gap: var(--space-3);
  }
</style>
