<script lang="ts">
  import { localeHref } from "$lib/core";
  import { PublicSection } from "$lib/components/layout";
  import * as m from "$lib/paraglide/messages";
  import ModeCard from "./cards/mode-card.svelte";
  import { GAMES_SECTION_ID, landingGames } from "./landing-games";
  import SectionHeading from "./section-heading.svelte";

  const games = $derived(landingGames());
</script>

<PublicSection class="modes-section" id={GAMES_SECTION_ID} label={m.landing_home_modes_kicker()}>
  <SectionHeading kicker={m.landing_home_modes_kicker()} />
  <div class="modes-section__grid">
    {#each games as game (game.id)}
      <ModeCard
        mark={game.id}
        href={localeHref(game.href)}
        title={game.title}
        body={game.body}
        players={game.players}
        duration={game.duration}
        pill={m.landing_home_modes_pill_live()}
        prop={game.prop}
      />
    {/each}
  </div>
</PublicSection>

<style>
  :global(.modes-section) {
    display: grid;
    gap: var(--space-6);
    margin-bottom: var(--public-section-gap);
  }

  .modes-section__grid {
    display: grid;
    gap: var(--space-4);
  }

  @media (min-width: 768px) {
    .modes-section__grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (min-width: 1024px) {
    .modes-section__grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
</style>
