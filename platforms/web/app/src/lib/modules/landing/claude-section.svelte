<script lang="ts">
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import { Button } from "@partyround/ui/button";
  import { PublicSection } from "$lib/components/layout";
  import { CLAUDE_PAGE_PATH, ClaudeChatScene } from "$lib/modules/claude";
  import * as m from "$lib/paraglide/messages";
  import SectionHeading from "./section-heading.svelte";
</script>

<PublicSection class="claude-section" labelledby="claude-section-title">
  <div class="claude-section__text" data-reveal>
    <SectionHeading
      id="claude-section-title"
      kicker={m.claude_kicker()}
      title={m.claude_hero_title()}
    >
      {#snippet copy()}{m.claude_hero_copy()}{/snippet}
    </SectionHeading>
    <Button href={CLAUDE_PAGE_PATH} variant="outline" size="lg">
      {m.claude_hero_connect()}
      <ArrowRight />
    </Button>
  </div>
  <ClaudeChatScene />
</PublicSection>

<style>
  :global(.claude-section) {
    display: grid;
    gap: var(--space-8);
    margin-bottom: var(--public-section-gap);
  }

  @media (min-width: 1024px) {
    :global(.claude-section) {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      align-items: center;
      gap: var(--space-16);
    }
  }

  .claude-section__text {
    display: grid;
    justify-items: start;
    gap: var(--space-6);
  }
</style>
