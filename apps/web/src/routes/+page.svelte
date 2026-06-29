<script lang="ts">
  import { page } from "$app/state";
  import { ArrowRight, Sparkles } from "@lucide/svelte";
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
              loading="lazy"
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
            <source srcset="/images/props/question-card-stack.webp" type="image/webp" />
            <img
              src="/images/props/question-card-stack.png"
              alt=""
              aria-hidden="true"
              loading="lazy"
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
    height: 12.5rem;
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
    top: 50%;
    left: 50%;
    display: grid;
    width: 70%;
    height: 84%;
    place-items: center;
    transform: translate(-50%, -50%);
  }

  .landing-mode__img img {
    display: block;
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    filter: drop-shadow(0 18px 24px rgba(0, 0, 0, 0.45));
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
