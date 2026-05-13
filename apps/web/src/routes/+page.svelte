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

<main class="public-stage public-stage--landing pb-16">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>PartyRound</span>
    </a>
    <div class="flex items-center gap-2">
      <Button variant="ghost" size="sm" href="/login" rel="nofollow">{m.landing_home_nav_sign_in()}</Button>
      <Button variant="ghost" size="sm" href="/app/dashboard" rel="nofollow" aria-label={m.landing_home_nav_rooms_aria()}>
        <LayoutDashboard />
        <span class="hidden sm:inline">{m.landing_home_nav_rooms()}</span>
      </Button>
    </div>
  </nav>

  <section class="landing-hero">
    <div class="flex flex-col items-start gap-7">
      <span class="public-kicker">{m.landing_home_hero_kicker()}</span>
      <div class="space-y-5">
        <h1 class="display-title">{m.landing_home_hero_title()}</h1>
        <p class="display-copy">
          {m.landing_home_hero_subtitle()}
        </p>
      </div>

      <div class="landing-actions">
        <div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button
            href="/join/DEMO42"
            size="lg"
            rel="nofollow"
            class="landing-primary-button w-full sm:w-auto"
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
            class="landing-secondary-button w-full sm:w-auto"
          >
            <Sparkles />
            {m.landing_home_cta_create_lobby()}
          </Button>
        </div>
        <a
          href="/online-party-games"
          class="text-sm font-semibold text-neutral-700 underline-offset-4 hover:text-neutral-950 hover:underline"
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
      <div class="space-y-4">
        <span class="public-kicker public-kicker--cyan">{m.landing_home_how_kicker()}</span>
        <h2>{m.landing_home_how_title()}</h2>
      </div>
      <p>
        {m.landing_home_how_subtitle()}
      </p>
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
            class="border-transparent !bg-white text-neutral-950 shadow-none hover:!bg-white/90"
          >
            {m.landing_home_cta_band_open_room()}
          </Button>
          <Button
            href="/login"
            size="lg"
            variant="ghost"
            rel="nofollow"
            class="!text-white/85 hover:!bg-white/10 hover:!text-white"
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
