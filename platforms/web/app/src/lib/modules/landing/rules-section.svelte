<script lang="ts">
  import type { GameModeId } from "@partyround/schema";
  import { guideFor, rulebookFor } from "@partyround/games";
  import { PublicSection } from "$lib/components/layout";
  import { GuideRoles, RuleSections } from "$lib/modules/game/guide";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import SectionHeading from "./section-heading.svelte";

  type Props = { gameId: GameModeId };

  let { gameId }: Props = $props();

  const guide = $derived(guideFor(gameId, getLocale()));
  const players = $derived(rulebookFor(gameId).players);
  const headingId = $derived(`rules-${gameId}`);
</script>

<!-- The same rulebook the room's "How to play" card and Claude read, so the page never drifts
     from the game. -->
<PublicSection class="rules-section" labelledby={headingId}>
  <SectionHeading
    id={headingId}
    kicker={m.game_guide_rules_kicker()}
    title={m.game_guide_rules_title({ game: guide.title })}
  >
    {#snippet copy()}
      {guide.summary}
      {m.game_guide_player_range({ min: players.min, max: players.max })}.
    {/snippet}
  </SectionHeading>
  <div class="rules-section__body" data-reveal>
    <GuideRoles {guide} />
    <RuleSections sections={[...guide.rules, guide.authoring]} />
  </div>
</PublicSection>

<style>
  :global(.rules-section) {
    display: grid;
    gap: var(--space-8);
    margin-bottom: var(--public-section-gap);
  }

  @media (min-width: 1024px) {
    :global(.rules-section) {
      grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
      align-items: start;
      gap: var(--space-16);
    }
  }

  .rules-section__body {
    display: grid;
    gap: var(--space-8);
  }
</style>
