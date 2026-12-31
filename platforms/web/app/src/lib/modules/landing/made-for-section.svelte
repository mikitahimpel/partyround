<script lang="ts">
  import { localeHref } from "$lib/core";
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import { Button } from "@partyround/ui/button";
  import { DisplayTitle, PublicKicker, PublicSection } from "$lib/components/layout";
  import * as m from "$lib/paraglide/messages";
  import type { PropName } from "$lib/components/prop";
  import FeatureCard from "./cards/feature-card.svelte";

  const useCases: ReadonlyArray<{ prop: PropName; title: string; line: string }> = $derived([
    {
      prop: "player-name-token",
      title: m.landing_home_made_for_remote_label(),
      line: m.landing_home_made_for_tile_remote(),
    },
    {
      prop: "host-pass-stage-cutout",
      title: m.landing_home_made_for_parties_label(),
      line: m.landing_home_made_for_tile_parties(),
    },
    {
      prop: "timer-puck",
      title: m.landing_home_made_for_teams_label(),
      line: m.landing_home_made_for_tile_teams(),
    },
    {
      prop: "question-card-stack",
      title: m.landing_home_made_for_classes_label(),
      line: m.landing_home_made_for_tile_classes(),
    },
  ]);
</script>

<PublicSection class="made-for" labelledby="made-for-title">
  <div class="made-for__copy" data-reveal>
    <PublicKicker>{m.landing_home_made_for_kicker()}</PublicKicker>
    <DisplayTitle as="h2" size="section">
      <span id="made-for-title">{m.landing_home_made_for_title()}</span>
    </DisplayTitle>
    <p>{m.landing_home_made_for_body()}</p>
    <div class="made-for__actions">
      <Button href={localeHref("/signup")} size="lg" rel="nofollow">
        {m.landing_home_made_for_create()}
        <ArrowRight />
      </Button>
      <Button href={localeHref("/online-party-games")} size="lg" variant="outline">
        {m.landing_home_made_for_browse()}
      </Button>
    </div>
  </div>

  <ul class="made-for__cases">
    {#each useCases as useCase (useCase.prop)}
      <li>
        <FeatureCard
          prop={useCase.prop}
          title={useCase.title}
        >
          {useCase.line}
        </FeatureCard>
      </li>
    {/each}
  </ul>
</PublicSection>

<style>
  :global(.made-for) {
    display: grid;
    gap: var(--space-10);
    margin-bottom: var(--public-section-gap);
  }

  @media (min-width: 1024px) {
    :global(.made-for) {
      grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
      align-items: center;
      gap: var(--space-16);
    }
  }

  .made-for__copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-4);
  }

  .made-for__copy > p {
    max-width: 34rem;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body-lg);
    line-height: var(--leading-relaxed);
    text-wrap: pretty;
  }

  .made-for__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin-top: var(--space-2);
  }

  /* On a phone the buttons fill the column, as they do in the hero. */
  @media (max-width: 479px) {
    .made-for__actions {
      display: grid;
      width: 100%;
    }
  }

  .made-for__cases {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* Every card fills its cell, so a row of two shares one height whatever the copy's length. */
  .made-for__cases > li {
    display: grid;
  }

  @media (min-width: 640px) {
    .made-for__cases {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-4);
    }
  }
</style>
