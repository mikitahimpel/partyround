<script lang="ts">
  import { localeHref } from "$lib/core";
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import Gamepad2 from "@lucide/svelte/icons/gamepad-2";
  import Sparkles from "@lucide/svelte/icons/sparkles";
  import Trophy from "@lucide/svelte/icons/trophy";
  import Users from "@lucide/svelte/icons/users";
  import { Button } from "@partyround/ui/button";
  import { DisplayTitle, PublicKicker, PublicSection } from "$lib/components/layout";
  import * as m from "$lib/paraglide/messages";

  const tiles = $derived([
    {
      icon: Users,
      label: m.landing_home_made_for_remote_label(),
      title: m.landing_home_made_for_tile_remote(),
    },
    {
      icon: Gamepad2,
      label: m.landing_home_made_for_parties_label(),
      title: m.landing_home_made_for_tile_parties(),
    },
    {
      icon: Trophy,
      label: m.landing_home_made_for_teams_label(),
      title: m.landing_home_made_for_tile_teams(),
    },
    {
      icon: Sparkles,
      label: m.landing_home_made_for_classes_label(),
      title: m.landing_home_made_for_tile_classes(),
    },
  ]);
</script>

<PublicSection class="made-for" labelledby="made-for-title">
  <div class="made-for__copy">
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

  <div class="made-for__showcase">
    <article class="made-for__feature" data-theme="dark">
      <img
        src="/images/props/lobby-invite-stage.png"
        alt=""
        aria-hidden="true"
        loading="lazy"
        width="1024"
        height="1024"
      />
      <div class="made-for__feature-copy">
        <h3>{m.landing_home_made_for_remote_title()}</h3>
        <p>{m.landing_home_made_for_remote_copy()}</p>
      </div>
      <dl class="made-for__stats">
        <div>
          <dt>{m.landing_home_made_for_room_code()}</dt>
          <dd>DEMO42</dd>
        </div>
        <div>
          <dt>{m.landing_home_made_for_joined()}</dt>
          <dd>4</dd>
        </div>
      </dl>
    </article>

    <ul class="made-for__tiles">
      {#each tiles as tile (tile.label)}
        <li>
          <span class="made-for__tile-head">
            <tile.icon aria-hidden="true" />
            <span class="made-for__label">{tile.label}</span>
          </span>
          <strong>{tile.title}</strong>
        </li>
      {/each}
    </ul>
  </div>
</PublicSection>

<style>
  :global(.made-for) {
    display: grid;
    gap: var(--space-10);
    margin-bottom: var(--space-24);
  }

  @media (min-width: 1024px) {
    :global(.made-for) {
      grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.1fr);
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

  .made-for__showcase {
    display: grid;
    gap: var(--space-3);
  }

  /* Copy and stats share the left column; the prop takes its own cell instead of hiding
     behind the text. */
  .made-for__feature {
    display: grid;
    grid-template-areas:
      "art"
      "copy"
      "stats";
    gap: var(--space-6);
    padding: var(--card-padding);
    color: var(--color-foreground);
    background: var(--color-stage);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
  }

  @media (min-width: 640px) {
    .made-for__feature {
      grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr);
      grid-template-areas:
        "copy art"
        "stats art";
      align-items: start;
    }
  }

  .made-for__feature img {
    grid-area: art;
    width: 100%;
    max-width: 18rem;
    height: auto;
    justify-self: center;
    align-self: center;
  }

  .made-for__stats {
    grid-area: stats;
    align-self: end;
  }

  .made-for__feature-copy {
    grid-area: copy;
    display: grid;
    gap: var(--space-2);
  }

  .made-for__label {
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  h3 {
    margin: 0;
    text-wrap: balance;
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    letter-spacing: var(--text-title-1--letter-spacing);
    line-height: var(--text-title-1--line-height);
  }

  .made-for__feature-copy p {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--leading-relaxed);
  }

  .made-for__stats {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-4);
    margin: 0;
  }

  .made-for__stats div {
    display: grid;
    gap: var(--space-1);
    padding-top: var(--space-3);
    border-top: 1px solid var(--color-border-strong);
  }

  dt {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }

  dd {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--text-xl);
    font-weight: var(--font-weight-semibold);
  }

  .made-for__tiles {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* Every tile has the same height and the same two rows, so the icons, the labels and the
     titles line up across the grid whatever the title's length. */
  @media (min-width: 640px) {
    .made-for__tiles {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-auto-rows: 1fr;
    }
  }

  .made-for__tiles li {
    display: grid;
    align-content: start;
    gap: var(--space-2);
    padding: var(--space-4) var(--space-5);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-nested-radius);
  }

  .made-for__tile-head {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .made-for__tile-head :global(svg) {
    flex: none;
    width: 1rem;
    height: 1rem;
    color: var(--color-accent-text);
  }

  .made-for__tiles strong {
    font-size: var(--text-body-lg);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--text-body-lg--letter-spacing);
    line-height: var(--leading-snug);
    text-wrap: balance;
  }
</style>
