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
    margin-bottom: var(--space-24);
  }

  @media (min-width: 1024px) {
    :global(.faq-section) {
      grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
      align-items: start;
      gap: var(--space-16);
    }
  }

  .faq-section__list {
    border-top: 1px solid var(--color-border);
  }
</style>
