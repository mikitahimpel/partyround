<script lang="ts">
  import type { RulebookSection } from "@partyround/game-sdk";
  import RuleText from "./rule-text.svelte";

  type Props = {
    sections: ReadonlyArray<RulebookSection>;
    /** The heading level the sections take in the page or dialog that holds them. */
    level?: 2 | 3;
  };

  let { sections, level = 3 }: Props = $props();
</script>

<div class="rule-sections">
  {#each sections as section (section.heading)}
    <section class="rule-sections__section">
      <svelte:element this={`h${level}`} class="rule-sections__heading">
        {section.heading}
      </svelte:element>
      <svelte:element this={section.ordered ? "ol" : "ul"} class="rule-sections__list">
        {#each section.items as item (item)}
          <li><RuleText text={item} /></li>
        {/each}
      </svelte:element>
    </section>
  {/each}
</div>

<style>
  .rule-sections {
    display: grid;
    gap: var(--space-5);
  }

  .rule-sections__section {
    display: grid;
    gap: var(--space-2);
  }

  .rule-sections__heading {
    margin: 0;
    font-size: var(--text-title-3);
    line-height: var(--text-title-3--line-height);
    font-weight: var(--font-weight-semibold);
  }

  .rule-sections__list {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding-inline-start: var(--space-5);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .rule-sections__list :global(strong) {
    color: var(--color-foreground);
    font-weight: var(--font-weight-semibold);
  }
</style>
