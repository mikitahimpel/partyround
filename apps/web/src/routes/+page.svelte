<script lang="ts">
  import { page } from "$app/state";
  import { ArrowRight, Gamepad2, Sparkles, Trophy, Users } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import {
    BrandLockup,
    DisplayCopy,
    DisplayTitle,
    PublicKicker,
    PublicNav,
    PublicStage,
  } from "$lib/components/layout";
  import { SceneCard, LiveRoomChip, HowItPlaysSection, CtaBand } from "$lib/modules/landing";
  import { Button } from "$lib/ui/components/button";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";

  const title = $derived(m.landing_home_seo_title());
  const description = $derived(m.landing_home_seo_description());

  const gamePages = $derived([
    {
      name: m.landing_home_game_whoami_name(),
      path: "/who-am-i-game-online",
      description: m.landing_home_game_whoami_description(),
    },
    {
      name: m.landing_home_game_quiz_name(),
      path: "/quiz-game-with-friends",
      description: m.landing_home_game_quiz_description(),
    },
  ]);

  const homeSchema = $derived([
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "PartyRound",
      description,
      url: page.url.origin,
      inLanguage: getLocale(),
      publisher: {
        "@type": "Organization",
        name: "PartyRound",
        url: page.url.origin,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "PartyRound",
      description,
      applicationCategory: "GameApplication",
      applicationSubCategory: m.landing_home_schema_app_subcategory(),
      operatingSystem: m.landing_home_schema_operating_system(),
      url: page.url.origin,
      image: new URL("/images/props/game-props-collage.png", page.url.origin).toString(),
      browserRequirements: m.landing_home_schema_browser_requirements(),
      isAccessibleForFree: true,
      inLanguage: getLocale(),
      featureList: [
        m.landing_home_schema_feature_1(),
        m.landing_home_schema_feature_2(),
        m.landing_home_schema_feature_3(),
        m.landing_home_schema_feature_4(),
      ],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: m.landing_home_schema_itemlist_name(),
      inLanguage: getLocale(),
      itemListElement: gamePages.map((game, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: game.name,
        description: game.description,
        url: new URL(game.path, page.url.origin).toString(),
      })),
    },
  ]);

  const proofPoints = $derived([
    {
      value: m.landing_home_proof_1_value(),
      label: m.landing_home_proof_1_label(),
    },
    {
      value: m.landing_home_proof_2_value(),
      label: m.landing_home_proof_2_label(),
    },
    {
      value: m.landing_home_proof_3_value(),
      label: m.landing_home_proof_3_label(),
    },
  ]);
</script>

<Seo {title} {description} path="/" jsonLd={homeSchema} />

<PublicStage variant="landing" class="landing-stage">
  <PublicNav>
    <BrandLockup />
    <div class="landing-nav__group">
      <Button variant="outline" size="sm" href="/login" rel="nofollow">{m.landing_home_nav_sign_in()}</Button>
    </div>
  </PublicNav>

  <section class="landing-hero">
    <div class="landing-hero__content">
      <PublicKicker>{m.landing_home_hero_kicker()}</PublicKicker>
      <div class="landing-hero__title-stack">
        <DisplayTitle>{m.landing_home_hero_title()}</DisplayTitle>
        <DisplayCopy>
          {m.landing_home_hero_subtitle()}
        </DisplayCopy>
      </div>

      <div class="landing-actions">
        <div class="landing-actions__row">
          <Button
            href="/join/DEMO42"
            size="lg"
            rel="nofollow"
            class="landing-primary-button landing-actions__btn"
          >
            <span>{m.landing_home_cta_enter_room()}</span>
            <span class="landing-button-code">DEMO42</span>
            <ArrowRight />
          </Button>
          <Button
            href="/signup"
            size="lg"
            variant="outline"
            rel="nofollow"
            class="landing-secondary-button landing-actions__btn"
          >
            <Sparkles />
            {m.landing_home_cta_create_lobby()}
          </Button>
        </div>
        <a
          href="/online-party-games"
          class="landing-explore-link"
        >
          {m.landing_home_explore_link()}
        </a>
      </div>
    </div>

    <SceneCard
      src="/images/props/game-room-hero.png"
      webpSrc="/images/props/game-room-hero.webp"
      width="1024"
      height="1024"
      loading="eager"
      fetchpriority="high"
      class="landing-hero-scene"
    >
      <LiveRoomChip
        status="open"
        statusLabel={m.landing_home_hero_card_status_open()}
        round={m.landing_home_hero_card_round()}
        code="DEMO42"
        playerCount={4}
        joinedLabel={m.landing_home_hero_card_joined({ count: 4 })}
      />
    </SceneCard>
  </section>

  <section class="landing-proof" aria-label={m.landing_home_proof_label()}>
    {#each proofPoints as point}
      <article>
        <strong>{point.value}</strong>
        <span>{point.label}</span>
      </article>
    {/each}
  </section>

  <HowItPlaysSection
    kicker={m.landing_home_how_kicker()}
    title={m.landing_home_how_title()}
    steps={[
      {
        num: "01",
        title: m.landing_home_how_step_1_title(),
        copy: m.landing_home_how_step_1_copy(),
        image: "/images/props/landing-how-open-room.png",
        webpImage: "/images/props/landing-how-open-room.webp",
      },
      {
        num: "02",
        title: m.landing_home_how_step_2_title(),
        copy: m.landing_home_how_step_2_copy(),
        image: "/images/props/landing-how-gather-seats.png",
        webpImage: "/images/props/landing-how-gather-seats.webp",
      },
      {
        num: "03",
        title: m.landing_home_how_step_3_title(),
        copy: m.landing_home_how_step_3_copy(),
        image: "/images/props/landing-how-run-round.png",
        webpImage: "/images/props/landing-how-run-round.webp",
      },
    ]}
  />

  <section class="landing-made-for">
    <div class="landing-made-for__copy">
      <PublicKicker>{m.landing_home_made_for_kicker()}</PublicKicker>
      <h2>{m.landing_home_made_for_title()}</h2>
      <p>{m.landing_home_made_for_body()}</p>
      <div class="landing-made-for__actions">
        <Button href="/signup" size="lg" rel="nofollow" class="landing-made-for__btn">
          {m.landing_home_made_for_create()}
          <ArrowRight />
        </Button>
        <Button
          href="/online-party-games"
          size="lg"
          variant="outline"
          class="landing-secondary-button landing-made-for__btn"
        >
          {m.landing_home_made_for_browse()}
        </Button>
      </div>
    </div>

    <div class="landing-made-for__showcase">
      <article class="landing-made-for__feature">
        <img src="/images/props/lobby-invite-stage.png" alt="" aria-hidden="true" />
        <div class="landing-made-for__shade"></div>
        <div class="landing-made-for__feature-content">
          <div class="landing-made-for__feature-top">
            <span class="landing-made-for__live">
              <i></i>
              {m.landing_home_made_for_live()}
            </span>
            <div>
              <p>{m.landing_home_made_for_remote_label()}</p>
              <h3>{m.landing_home_made_for_remote_title()}</h3>
              <span>{m.landing_home_made_for_remote_copy()}</span>
            </div>
          </div>

          <dl class="landing-made-for__stats">
            <div>
              <dt>{m.landing_home_made_for_room_code()}</dt>
              <dd>DEMO42</dd>
            </div>
            <div>
              <dt>{m.landing_home_made_for_joined()}</dt>
              <dd>4</dd>
            </div>
          </dl>
        </div>
      </article>

      <div class="landing-made-for__tiles">
        <article>
          <Users />
          <p>{m.landing_home_made_for_remote_label()}</p>
          <h3>{m.landing_home_made_for_tile_remote()}</h3>
        </article>
        <article>
          <Gamepad2 />
          <p>{m.landing_home_made_for_parties_label()}</p>
          <h3>{m.landing_home_made_for_tile_parties()}</h3>
        </article>
        <article>
          <Trophy />
          <p>{m.landing_home_made_for_teams_label()}</p>
          <h3>{m.landing_home_made_for_tile_teams()}</h3>
        </article>
        <article>
          <Sparkles />
          <p>{m.landing_home_made_for_classes_label()}</p>
          <h3>{m.landing_home_made_for_tile_classes()}</h3>
        </article>
      </div>
    </div>
  </section>

  <section class="landing-modes">
    <div class="landing-how__head">
      <PublicKicker variant="yellow">{m.landing_home_modes_kicker()}</PublicKicker>
    </div>
    <div class="landing-modes__grid">
      <a href="/who-am-i-game-online" class="landing-mode">
        <div class="landing-mode__img">
          <picture>
            <source srcset="/images/props/who-am-i-stage-cutout.webp" type="image/webp" />
            <img
              src="/images/props/who-am-i-stage-cutout.png"
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              width="1024"
              height="1024"
            />
          </picture>
        </div>
        <div class="landing-mode__row">
          <h3>{m.landing_home_modes_whoami_title()}</h3>
          <span class="landing-mode__pill">{m.landing_home_modes_pill_live()}</span>
        </div>
        <p class="landing-mode__body">
          {m.landing_home_modes_whoami_body()}
        </p>
        <div class="landing-mode__meta">
          <span>{m.landing_home_modes_whoami_players()}</span><span>·</span><span>{m.landing_home_modes_whoami_duration()}</span>
        </div>
      </a>
      <a href="/quiz-game-with-friends" class="landing-mode">
        <div class="landing-mode__img">
          <picture>
            <img
              src="/images/props/quiz-podium-stage-cutout.png"
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              width="1024"
              height="1024"
            />
          </picture>
        </div>
        <div class="landing-mode__row">
          <h3>{m.landing_home_modes_quiz_title()}</h3>
          <span class="landing-mode__pill">{m.landing_home_modes_pill_live()}</span>
        </div>
        <p class="landing-mode__body">
          {m.landing_home_modes_quiz_body()}
        </p>
        <div class="landing-mode__meta">
          <span>{m.landing_home_modes_quiz_players()}</span><span>·</span><span>{m.landing_home_modes_quiz_duration()}</span>
        </div>
      </a>
    </div>
  </section>

  <CtaBand
    kicker={m.landing_home_cta_band_kicker()}
    title={m.landing_home_cta_band_title()}
    artSrc="/images/props/invite-code-tile.png"
    artWebpSrc="/images/props/invite-code-tile.webp"
    artWidth="1536"
    artHeight="1024"
  >
    {#snippet actions()}
      <Button
        href="/signup"
        size="lg"
        variant="secondary"
        rel="nofollow"
        class="landing-cta__btn-primary"
      >
        {m.landing_home_cta_band_open_room()}
      </Button>
      <Button
        href="/login"
        size="lg"
        variant="ghost"
        rel="nofollow"
        class="landing-cta__btn-ghost"
      >
        {m.landing_home_cta_band_sign_in()}
        <ArrowRight />
      </Button>
    {/snippet}
  </CtaBand>
</PublicStage>

<style>
  :global(.landing-stage) {
    padding-bottom: var(--space-16);
  }

  .landing-hero {
    position: relative;
    z-index: 10;
    display: grid;
    width: min(100%, 78rem);
    align-items: center;
    margin-inline: auto;
    gap: clamp(2.5rem, 5vw, 5rem);
    padding: clamp(1.25rem, 4vw, 2.5rem) clamp(1.5rem, 5vw, 3rem) 2rem;
    min-height: calc(100dvh - 5.5rem);
    align-content: center;
    padding-block: clamp(0.75rem, 2vh, 2rem) clamp(1rem, 3vh, 2.5rem);
  }

  @media (min-width: 1024px) {
    .landing-hero {
      grid-template-columns: 1fr 1.05fr;
    }
  }

  @media (max-width: 640px) {
    .landing-hero {
      gap: 0.9rem;
      padding-top: 0.75rem;
    }
  }

  .landing-nav__group {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .landing-hero__content {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: clamp(1rem, 2.5vh, 1.75rem);
  }

  .landing-hero__title-stack > :global(* + *) {
    margin-top: clamp(0.75rem, 1.6vh, 1.25rem);
  }

  :global(.public-stage.landing-stage .display-title) {
    font-size: clamp(2.25rem, min(5.6vw, 9.5dvh), 6.25rem);
    line-height: 0.96;
  }

  :global(.public-stage.landing-stage .display-copy) {
    font-size: clamp(0.92rem, 1.7dvh, 1.08rem);
    line-height: 1.5;
  }

  .landing-actions__row {
    display: flex;
    width: 100%;
    flex-direction: column;
    gap: var(--space-3);
  }

  @media (min-width: 640px) {
    .landing-actions__row {
      width: auto;
      flex-direction: row;
    }
  }

  :global(.landing-actions__btn) {
    width: 100%;
  }

  @media (min-width: 640px) {
    :global(.landing-actions__btn) {
      width: auto;
    }
  }

  .landing-explore-link {
    font-size: var(--text-sm);
    line-height: var(--leading-sm);
    font-weight: var(--font-semibold);
    color: rgba(16, 16, 20, 0.55);
    text-underline-offset: 4px;
  }

  .landing-explore-link:hover {
    color: #0a0a0a;
    text-decoration: underline;
  }

  :global(.landing-hero-scene) {
    justify-self: center;
    width: 100%;
    max-width: min(100%, 20rem);
  }

  @media (min-width: 768px) {
    :global(.landing-hero-scene) {
      justify-self: end;
      max-width: none;
    }
  }

  .landing-actions {
    display: grid;
    gap: 1rem;
    width: 100%;
  }

  .landing-proof {
    position: relative;
    z-index: 10;
    display: grid;
    grid-template-columns: 1fr;
    gap: var(--space-3);
    width: 100%;
    max-width: 78rem;
    margin: -0.5rem auto 0;
    padding: 0 clamp(1.5rem, 5vw, 3rem) 2.5rem;
  }

  @media (min-width: 720px) {
    .landing-proof {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  .landing-proof article {
    display: grid;
    gap: 0.25rem;
    min-height: 5.35rem;
    padding: 1rem 1.1rem;
    background: rgba(255, 255, 255, 0.72);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow: 0 14px 34px rgba(16, 16, 20, 0.055);
    backdrop-filter: blur(18px);
  }

  .landing-proof strong {
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.08rem, 2vw, 1.35rem);
    font-weight: 650;
    line-height: 1.05;
  }

  .landing-proof span {
    color: #626268;
    font-size: var(--text-sm);
    line-height: var(--leading-sm);
  }

  :global(.landing-primary-button) {
    min-width: min(100%, 15rem);
  }

  :global(.landing-secondary-button) {
    border-color: rgba(16, 16, 20, 0.12);
    background: rgba(255, 255, 255, 0.54);
    box-shadow:
      0 14px 30px rgba(16, 16, 20, 0.07),
      inset 0 1px 0 rgba(255, 255, 255, 0.64);
    backdrop-filter: blur(18px);
  }

  :global(.landing-button-code) {
    display: inline-flex;
    align-items: center;
    min-height: 1.35rem;
    margin-left: 0.15rem;
    padding-left: 0.65rem;
    color: rgba(255, 255, 255, 0.68);
    font-size: 0.72rem;
    font-weight: 780;
    border-left: 1px solid rgba(255, 255, 255, 0.2);
  }

  .landing-made-for {
    position: relative;
    z-index: 10;
    display: grid;
    gap: clamp(2rem, 4vw, 3.5rem);
    width: 100%;
    max-width: 78rem;
    margin-inline: auto;
    padding: 0 clamp(1.5rem, 5vw, 3rem) 5rem;
  }

  @media (min-width: 1024px) {
    .landing-made-for {
      grid-template-columns: 0.74fr 1fr;
      align-items: center;
    }
  }

  .landing-made-for__copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-4);
  }

  .landing-made-for__copy h2 {
    margin: 0;
    max-width: 15ch;
    color: #08080a;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2rem, 4.4vw, 3.4rem);
    font-weight: 680;
    line-height: 1.04;
    text-wrap: balance;
  }

  .landing-made-for__copy p {
    margin: 0;
    max-width: 34rem;
    color: #525258;
    font-size: 1rem;
    line-height: 1.7;
  }

  .landing-made-for__actions {
    display: flex;
    width: 100%;
    flex-direction: column;
    gap: var(--space-3);
  }

  @media (min-width: 640px) {
    .landing-made-for__actions {
      width: auto;
      flex-direction: row;
    }
  }

  :global(.landing-made-for__btn) {
    width: 100%;
  }

  @media (min-width: 640px) {
    :global(.landing-made-for__btn) {
      width: auto;
    }
  }

  .landing-made-for__showcase {
    display: grid;
    gap: var(--space-4);
  }

  .landing-made-for__feature {
    position: relative;
    min-height: 26rem;
    overflow: hidden;
    color: #fff;
    background: #101014;
    border: 1px solid rgba(16, 16, 20, 0.12);
    border-radius: var(--radius);
    box-shadow: 0 24px 70px rgba(16, 16, 20, 0.18);
  }

  .landing-made-for__feature img {
    position: absolute;
    right: -7rem;
    bottom: -6.75rem;
    width: min(34rem, 92vw);
    max-width: none;
    opacity: 0.82;
  }

  .landing-made-for__shade {
    position: absolute;
    inset: 0;
    background:
      linear-gradient(90deg, rgba(16, 16, 20, 0.96) 0%, rgba(16, 16, 20, 0.76) 48%, rgba(16, 16, 20, 0.2) 100%),
      linear-gradient(180deg, rgba(16, 16, 20, 0.18), rgba(16, 16, 20, 0.44));
  }

  .landing-made-for__feature-content {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 26rem;
    gap: 2rem;
    padding: clamp(1.25rem, 4vw, 1.75rem);
  }

  .landing-made-for__feature-top {
    display: grid;
    gap: var(--space-4);
    max-width: 24rem;
  }

  .landing-made-for__live {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    width: fit-content;
    min-height: 2rem;
    padding: 0.34rem 0.58rem;
    color: rgba(255, 255, 255, 0.76);
    font-size: 0.68rem;
    font-weight: 780;
    line-height: 1;
    text-transform: uppercase;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: 0.5rem;
    box-shadow: 0 14px 32px rgba(16, 16, 20, 0.16);
  }

  .landing-made-for__live i {
    width: 0.5rem;
    height: 0.5rem;
    background: #ff6a3d;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(255, 106, 61, 0.16);
  }

  .landing-made-for__feature p {
    margin: 0 0 0.72rem;
    color: rgba(255, 255, 255, 0.58);
    font-size: 0.72rem;
    font-weight: 760;
    line-height: 1;
    text-transform: uppercase;
  }

  .landing-made-for__feature h3 {
    margin: 0;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.25rem, 5vw, 3.25rem);
    font-weight: 650;
    line-height: 0.98;
    text-wrap: balance;
  }

  .landing-made-for__feature span:not(.landing-made-for__live) {
    display: block;
    margin-top: 1rem;
    color: rgba(255, 255, 255, 0.72);
    font-size: 0.92rem;
    line-height: 1.55;
  }

  .landing-made-for__stats {
    display: grid;
    max-width: 24rem;
    gap: 0;
    margin: 0;
    color: rgba(255, 255, 255, 0.74);
    font-size: 0.9rem;
  }

  .landing-made-for__stats div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding-top: 0.82rem;
    border-top: 1px solid rgba(255, 255, 255, 0.15);
  }

  .landing-made-for__stats div + div {
    margin-top: 0.82rem;
  }

  .landing-made-for__stats dt {
    margin: 0;
    color: rgba(255, 255, 255, 0.72);
  }

  .landing-made-for__stats dd {
    margin: 0;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1.25rem;
    font-weight: 650;
  }

  .landing-made-for__tiles {
    display: grid;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.72);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow: 0 14px 34px rgba(16, 16, 20, 0.06);
    backdrop-filter: blur(18px);
  }

  @media (min-width: 640px) {
    .landing-made-for__tiles {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  .landing-made-for__tiles article {
    min-height: 10rem;
    padding: 1.1rem;
    border-bottom: 1px solid rgba(16, 16, 20, 0.1);
  }

  @media (min-width: 640px) {
    .landing-made-for__tiles article:nth-child(odd) {
      border-right: 1px solid rgba(16, 16, 20, 0.1);
    }

    .landing-made-for__tiles article:nth-last-child(-n + 2) {
      border-bottom: 0;
    }
  }

  .landing-made-for__tiles article:last-child {
    border-bottom: 0;
  }

  .landing-made-for__tiles article :global(svg) {
    width: 1.25rem;
    height: 1.25rem;
    margin-bottom: 1rem;
    color: #101014;
  }

  .landing-made-for__tiles p {
    margin: 0;
    color: #73737a;
    font-size: 0.72rem;
    font-weight: 760;
    line-height: 1;
    text-transform: uppercase;
  }

  .landing-made-for__tiles h3 {
    margin: 0.58rem 0 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.25rem, 2.4vw, 1.55rem);
    font-weight: 650;
    line-height: 1.08;
    text-wrap: balance;
  }

  @media (max-width: 640px) {
    .landing-made-for__feature {
      min-height: 25rem;
    }

    .landing-made-for__feature img {
      right: -10rem;
      bottom: -5.75rem;
      width: 31rem;
    }

    .landing-made-for__shade {
      background:
        linear-gradient(90deg, rgba(16, 16, 20, 0.94), rgba(16, 16, 20, 0.54)),
        linear-gradient(180deg, rgba(16, 16, 20, 0.22), rgba(16, 16, 20, 0.58));
    }

    .landing-made-for__tiles article {
      min-height: 8.75rem;
    }
  }

  .landing-modes {
    position: relative;
    z-index: 10;
    display: grid;
    gap: 1.75rem;
    width: 100%;
    max-width: 78rem;
    margin-inline: auto;
    padding: 0 clamp(1.5rem, 5vw, 3rem) 5rem;
  }

  .landing-modes__grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: var(--space-4);
  }

  @media (min-width: 640px) {
    .landing-modes__grid {
      grid-template-columns: 1.05fr 1fr;
    }
  }

  .landing-mode {
    display: flex;
    flex-direction: column;
    gap: 0.92rem;
    min-height: 20rem;
    padding: 1.5rem;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow: 0 18px 44px rgba(16, 16, 20, 0.06);
    transition: all 200ms;
  }

  .landing-mode:hover {
    transform: translateY(-2px);
    border-color: rgba(16, 16, 20, 0.18);
    box-shadow: 0 22px 50px rgba(16, 16, 20, 0.1);
  }

  .landing-mode__img {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    height: auto;
    min-height: clamp(13.5rem, 56vw, 15rem);
    max-height: 18.5rem;
    overflow: hidden;
    background:
      radial-gradient(ellipse at 25% 35%, rgba(150, 95, 70, 0.45), transparent 55%),
      radial-gradient(ellipse at 80% 70%, rgba(70, 80, 110, 0.3), transparent 60%),
      linear-gradient(140deg, #1d1c20 0%, #0d0c10 70%);
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 0.5rem;
  }

  .landing-mode__img::after {
    position: absolute;
    inset: 0;
    pointer-events: none;
    content: "";
    background: radial-gradient(ellipse at 50% 55%, transparent 45%, rgba(8, 6, 8, 0.55) 100%);
  }

  .landing-mode__img picture {
    position: absolute;
    inset: clamp(0.75rem, 1.6vw, 1rem);
    display: block;
  }

  .landing-mode__img img {
    position: absolute;
    top: 50%;
    left: 50%;
    display: block;
    width: auto;
    height: 100%;
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    filter: drop-shadow(0 18px 24px rgba(0, 0, 0, 0.45));
    transform: translate(-50%, -50%);
  }

  .landing-mode__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .landing-mode__row h3 {
    margin: 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.5rem, 2.6vw, 2rem);
    font-weight: 600;
    line-height: 1.1;
  }

  .landing-mode__body {
    margin: 0;
    color: #525258;
    font-size: 0.92rem;
    line-height: 1.55;
  }

  .landing-mode__meta {
    display: flex;
    align-items: center;
    gap: 0.62rem;
    color: #7a7a82;
    font-size: 0.82rem;
  }

  .landing-mode__meta span {
    font-weight: 500;
  }

  .landing-mode__pill {
    display: inline-flex;
    align-items: center;
    gap: 0.32rem;
    padding: 0.18rem 0.6rem;
    color: #047857;
    font-size: 0.7rem;
    font-weight: 720;
    letter-spacing: 0.04em;
    background: rgba(16, 185, 129, 0.13);
    border-radius: 999px;
  }

  @media (max-width: 640px) {
    .landing-actions :global(.flex) {
      gap: 0.75rem;
    }

    .landing-mode__img {
      min-height: 0;
    }
  }

  @media (max-width: 380px) {
    :global(.landing-primary-button svg),
    :global(.landing-secondary-button svg) {
      display: none;
    }

    :global(.landing-button-code) {
      margin-left: 0;
      padding-left: 0.5rem;
    }
  }
</style>
