<script lang="ts">
  import { page } from "$app/state";
  import { ArrowRight, LayoutDashboard, Sparkles } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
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
</script>

<Seo {title} {description} path="/" jsonLd={homeSchema} />

<main class="public-stage public-stage--landing landing-stage">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>PartyRound</span>
    </a>
    <div class="landing-nav__group">
      <Button variant="ghost" size="sm" href="/login" rel="nofollow">{m.landing_home_nav_sign_in()}</Button>
      <Button variant="ghost" size="sm" href="/app/dashboard" rel="nofollow" aria-label={m.landing_home_nav_rooms_aria()}>
        <LayoutDashboard />
        <span class="landing-nav__rooms-label">{m.landing_home_nav_rooms()}</span>
      </Button>
    </div>
  </nav>

  <section class="landing-hero">
    <div class="landing-hero__content">
      <span class="public-kicker">{m.landing_home_hero_kicker()}</span>
      <div class="landing-hero__title-stack">
        <h1 class="display-title">{m.landing_home_hero_title()}</h1>
        <p class="display-copy">
          {m.landing_home_hero_subtitle()}
        </p>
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
            href="/login"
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

    <div class="landing-hero-art" aria-hidden="true">
      <img class="landing-hero-art__img" src="/images/props/game-room-hero.png" alt="" />
      <div class="landing-room-card landing-room-card--chip">
        <div class="landing-room-card__meta">
          <span><i></i> {m.landing_home_hero_card_status_open()}</span>
          <span>{m.landing_home_hero_card_round()}</span>
        </div>
        <strong>DEMO42</strong>
        <div class="landing-room-card__players landing-room-card__players--dots">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <em>{m.landing_home_hero_card_joined({ count: 4 })}</em>
        </div>
      </div>
    </div>
  </section>

  <section class="landing-how">
    <div class="landing-how__head">
      <div class="landing-how__head-stack">
        <span class="public-kicker public-kicker--cyan">{m.landing_home_how_kicker()}</span>
        <h2>{m.landing_home_how_title()}</h2>
      </div>
    </div>

    <div class="landing-how__grid">
      <article class="landing-how__card">
        <img
          class="landing-how__image"
          src="/images/props/landing-how-open-room.png"
          alt=""
          loading="lazy"
          decoding="async"
          width="512"
          height="512"
        />
        <span class="landing-how__num">01</span>
        <h3>{m.landing_home_how_step_1_title()}</h3>
        <p>
          {m.landing_home_how_step_1_copy()}
        </p>
      </article>
      <article class="landing-how__card">
        <img
          class="landing-how__image"
          src="/images/props/landing-how-gather-seats.png"
          alt=""
          loading="lazy"
          decoding="async"
          width="512"
          height="512"
        />
        <span class="landing-how__num">02</span>
        <h3>{m.landing_home_how_step_2_title()}</h3>
        <p>
          {m.landing_home_how_step_2_copy()}
        </p>
      </article>
      <article class="landing-how__card">
        <img
          class="landing-how__image"
          src="/images/props/landing-how-run-round.png"
          alt=""
          loading="lazy"
          decoding="async"
          width="512"
          height="512"
        />
        <span class="landing-how__num">03</span>
        <h3>{m.landing_home_how_step_3_title()}</h3>
        <p>
          {m.landing_home_how_step_3_copy()}
        </p>
      </article>
    </div>
  </section>

  <section class="landing-modes">
    <div class="landing-how__head">
      <span class="public-kicker public-kicker--yellow">{m.landing_home_modes_kicker()}</span>
    </div>
    <div class="landing-modes__grid">
      <a href="/who-am-i-game-online" class="landing-mode">
        <div class="landing-mode__img">
          <img src="/images/props/who-am-i-stage-cutout.png" alt="" aria-hidden="true" />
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
          <img src="/images/props/question-card-stack.png" alt="" aria-hidden="true" />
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

  <section class="landing-cta">
    <div class="landing-cta__card">
      <div class="landing-cta__copy">
        <span class="landing-cta__kicker">{m.landing_home_cta_band_kicker()}</span>
        <h2>{m.landing_home_cta_band_title()}</h2>
        <div class="landing-cta__actions">
          <Button
            href="/login"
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
        </div>
      </div>
      <div class="landing-cta__art" aria-hidden="true">
        <img src="/images/props/invite-code-tile.png" alt="" />
      </div>
    </div>
  </section>
</main>

<style>
  .landing-stage {
    padding-bottom: var(--space-16);
  }

  @media (min-width: 768px) {
    .landing-hero {
      min-height: calc(100dvh - 5.5rem);
      align-content: center;
      padding-block: clamp(0.75rem, 2vh, 2rem) clamp(1rem, 3vh, 2.5rem);
    }
  }

  .landing-nav__group {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .landing-nav__rooms-label {
    display: none;
  }

  @media (min-width: 640px) {
    .landing-nav__rooms-label {
      display: inline;
    }
  }

  .landing-hero__content {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: clamp(1rem, 2.5vh, 1.75rem);
  }

  .landing-hero__title-stack > * + * {
    margin-top: clamp(0.75rem, 1.6vh, 1.25rem);
  }

  :global(.landing-stage .display-title) {
    font-size: clamp(2.25rem, min(5.6vw, 9.5dvh), 6.25rem);
    line-height: 0.96;
  }

  :global(.landing-stage .display-copy) {
    font-size: clamp(0.92rem, 1.7dvh, 1.08rem);
    line-height: 1.5;
  }

  .landing-how__head-stack > * + * {
    margin-top: var(--space-4);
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
    color: #404040;
    text-decoration: none;
    text-underline-offset: 4px;
  }

  .landing-explore-link:hover {
    color: #0a0a0a;
    text-decoration: underline;
  }

  :global(.landing-cta__btn-primary) {
    border-color: transparent !important;
    background: #ffffff !important;
    color: #0a0a0a !important;
    box-shadow: none !important;
  }

  :global(.landing-cta__btn-primary:hover) {
    background: rgba(255, 255, 255, 0.9) !important;
  }

  :global(.landing-cta__btn-ghost) {
    color: rgba(255, 255, 255, 0.85) !important;
  }

  :global(.landing-cta__btn-ghost:hover) {
    background: rgba(255, 255, 255, 0.1) !important;
    color: #ffffff !important;
  }

  .public-kicker--yellow::before {
    background: #f5d75c;
    box-shadow: 0 0 0 4px rgba(245, 215, 92, 0.22);
  }

  .landing-hero-art {
    position: relative;
    justify-self: end;
    width: 100%;
    aspect-ratio: 1.07 / 1;
    overflow: hidden;
    background:
      radial-gradient(ellipse at 22% 38%, rgba(150, 95, 70, 0.55), transparent 55%),
      radial-gradient(ellipse at 85% 65%, rgba(70, 70, 80, 0.3), transparent 60%),
      linear-gradient(135deg, #1c1612 0%, #0c0a0c 65%);
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 1.35rem;
    box-shadow: 0 30px 80px rgba(16, 16, 20, 0.2);
  }

  .landing-hero-art__img {
    position: absolute;
    top: 4%;
    right: 2%;
    bottom: 2%;
    left: 6%;
    width: 92%;
    height: auto;
    filter: saturate(0.82) brightness(0.96) contrast(1.05);
  }

  .landing-hero-art::before {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
    content: "";
    background: radial-gradient(ellipse at 65% 55%, rgba(70, 120, 190, 0.18), transparent 55%);
    mix-blend-mode: soft-light;
  }

  .landing-hero-art::after {
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
    content: "";
    background: radial-gradient(ellipse at 30% 50%, transparent 40%, rgba(8, 6, 8, 0.55) 100%);
  }

  .landing-hero-art > .landing-room-card {
    z-index: 3;
  }

  .landing-actions {
    display: grid;
    gap: 1rem;
    width: 100%;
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

  .landing-how {
    position: relative;
    z-index: 10;
    display: grid;
    gap: 1.75rem;
    width: 100%;
    max-width: 78rem;
    margin-inline: auto;
    padding: 3.75rem clamp(1.5rem, 5vw, 3rem) 5rem;
  }

  .landing-how__head {
    display: flex;
    align-items: end;
    justify-content: space-between;
    gap: 1.85rem;
    flex-wrap: wrap;
  }

  .landing-how__head h2 {
    margin: 0;
    max-width: 18ch;
    color: #08080a;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2rem, 4vw, 3rem);
    font-weight: 680;
    line-height: 1.04;
    letter-spacing: 0;
    text-wrap: balance;
  }

  .landing-how__grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1.15rem;
  }

  .landing-how__card {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 1.4rem;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow: 0 18px 44px rgba(16, 16, 20, 0.06);
  }

  .landing-how__image {
    display: block;
    box-sizing: border-box;
    width: 100%;
    height: auto;
    margin: 0 0 0.85rem;
    padding: 0.9rem;
    aspect-ratio: 16 / 10;
    object-fit: contain;
    background:
      radial-gradient(ellipse at 28% 32%, rgba(220, 150, 100, 0.32), transparent 58%),
      radial-gradient(ellipse at 78% 78%, rgba(90, 100, 130, 0.22), transparent 62%),
      linear-gradient(150deg, #1f1d22 0%, #0e0d11 75%);
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 0.6rem;
    box-shadow: inset 0 0 4rem rgba(8, 6, 8, 0.5);
  }

  .landing-how__num {
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 0.875rem;
    font-weight: 600;
    color: #9a9aa3;
  }

  .landing-how__card h3 {
    margin: 0.4rem 0 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1.25rem;
    font-weight: 600;
    line-height: 1.2;
  }

  .landing-how__card p {
    margin: 0;
    color: #525258;
    font-size: 0.875rem;
    line-height: 1.55;
  }

  @media (max-width: 768px) {
    .landing-how__grid {
      grid-template-columns: 1fr;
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
    grid-template-columns: 1.05fr 1fr;
    gap: 1.15rem;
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
    text-decoration: none;
    color: inherit;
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

  .landing-mode__img img {
    position: absolute;
    top: 50%;
    left: 50%;
    max-width: 70%;
    max-height: 84%;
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

  @media (max-width: 768px) {
    .landing-modes__grid {
      grid-template-columns: 1fr;
    }
  }

  .landing-cta {
    position: relative;
    z-index: 10;
    display: grid;
    width: 100%;
    max-width: 78rem;
    margin-inline: auto;
    padding: 0 clamp(1.5rem, 5vw, 3rem) 5rem;
  }

  .landing-cta__card {
    display: grid;
    align-items: center;
    gap: 1.85rem;
    grid-template-columns: 1.4fr 1fr;
    position: relative;
    overflow: hidden;
    padding: 1.65rem;
    background:
      radial-gradient(circle at 86% 30%, rgba(245, 215, 92, 0.18), transparent 12rem),
      radial-gradient(circle at 18% 14%, rgba(35, 183, 210, 0.18), transparent 14rem),
      linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: var(--radius);
    color: rgba(255, 255, 255, 0.92);
    box-shadow: 0 24px 70px rgba(16, 16, 20, 0.22);
  }

  .landing-cta__copy h2 {
    margin: 1rem 0 0;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2rem, 4vw, 3rem);
    font-weight: 600;
    line-height: 1.04;
    color: #fff;
    text-wrap: balance;
  }

  .landing-cta__kicker {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.38rem 0.7rem;
    font-size: 0.72rem;
    font-weight: 720;
    text-transform: uppercase;
    letter-spacing: 0;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 999px;
    color: #fff;
  }

  .landing-cta__kicker::before {
    width: 0.42rem;
    height: 0.42rem;
    content: "";
    background: #23b7d2;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(35, 183, 210, 0.18);
  }

  .landing-cta__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.625rem;
    margin-top: 1.35rem;
  }

  .landing-cta__art {
    justify-self: end;
  }

  .landing-cta__art img {
    max-width: 100%;
    max-height: 13.75rem;
  }

  @media (max-width: 768px) {
    .landing-cta__card {
      grid-template-columns: 1fr;
    }

    .landing-cta__art {
      justify-self: start;
    }
  }

  .landing-room-card__players--dots {
    gap: 0.32rem;
  }

  .landing-room-card__players--dots span {
    width: 0.55rem;
    height: 0.55rem;
    border: 0;
    background: #23b7d2;
    box-shadow: none;
  }

  .landing-room-card__players--dots span:nth-child(2) {
    margin-left: 0;
    background: #ff6a3d;
  }

  .landing-room-card__players--dots span:nth-child(3) {
    margin-left: 0;
    background: #f5d75c;
  }

  .landing-room-card__players--dots span:nth-child(4) {
    margin-left: 0;
    background: #f6f4ef;
  }

  .landing-room-card__players--dots em {
    margin-left: 0.5rem;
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
