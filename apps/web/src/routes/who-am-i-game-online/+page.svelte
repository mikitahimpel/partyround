<script lang="ts">
  import { page } from "$app/state";
  import { ArrowRight } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { CtaBand, HowItPlaysSection, LiveRoomChip, SceneCard } from "$lib/modules/landing";
  import { Button } from "$lib/ui/components/button";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";

  const title = $derived(m.landing_whoami_seo_title());
  const description = $derived(m.landing_whoami_seo_description());

  const faqItems = $derived([
    {
      question: m.landing_whoami_faq_q1(),
      answer: m.landing_whoami_faq_a1(),
    },
    {
      question: m.landing_whoami_faq_q2(),
      answer: m.landing_whoami_faq_a2(),
    },
    {
      question: m.landing_whoami_faq_q3(),
      answer: m.landing_whoami_faq_a3(),
    },
  ]);

  const steps = $derived([
    {
      num: "01",
      title: m.landing_whoami_feature1_title(),
      copy: m.landing_whoami_feature1_copy(),
      image: "/images/props/mystery-role-token.png",
    },
    {
      num: "02",
      title: m.landing_whoami_feature2_title(),
      copy: m.landing_whoami_feature2_copy(),
      image: "/images/props/who-am-i-stage-cutout.png",
    },
    {
      num: "03",
      title: m.landing_whoami_feature3_title(),
      copy: m.landing_whoami_feature3_copy(),
      image: "/images/props/host-pass-stage-cutout.png",
    },
  ]);

  const pageSchema = $derived([
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: m.landing_whoami_schema_name(),
      description,
      inLanguage: getLocale(),
      url: new URL("/who-am-i-game-online", page.url.origin).toString(),
      isPartOf: {
        "@type": "WebSite",
        name: "PartyRound",
        url: page.url.origin,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: getLocale(),
      mainEntity: faqItems.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ]);
</script>

<Seo {title} {description} path="/who-am-i-game-online" jsonLd={pageSchema} />

<main class="public-stage public-stage--landing landing-stage">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>PartyRound</span>
    </a>
    <Button variant="ghost" size="sm" href="/online-party-games">{m.landing_whoami_nav_all_games()}</Button>
  </nav>

  <section class="landing-hero">
    <div class="landing-hero__content">
      <span class="public-kicker">{m.landing_whoami_kicker()}</span>
      <div class="landing-hero__title-stack">
        <h1 class="display-title landing-hero__title">{m.landing_whoami_hero_title()}</h1>
        <p class="display-copy">
          {m.landing_whoami_hero_copy()}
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
            <span>{m.landing_whoami_cta_join_demo()}</span>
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
            {m.landing_whoami_cta_create()}
          </Button>
        </div>
      </div>
    </div>

    <SceneCard src="/images/props/who-am-i-stage.png" class="landing-hero-scene">
      <LiveRoomChip
        status="open"
        statusLabel={m.landing_home_hero_card_status_open()}
        round={m.landing_whoami_card_meta_round()}
        code="DEMO42"
        playerCount={4}
        joinedLabel={m.landing_whoami_card_players_caption({ count: 4 })}
      />
    </SceneCard>
  </section>

  <HowItPlaysSection
    kicker={m.landing_home_how_kicker()}
    title={m.landing_whoami_questions_title()}
    {steps}
  />

  <section class="landing-faq">
    <div class="landing-faq__intro">
      <span class="public-kicker public-kicker--yellow">{m.landing_whoami_questions_kicker()}</span>
      <p class="landing-faq__copy">
        {m.landing_whoami_questions_copy_before()}
        <a href="/online-party-games" class="landing-faq__link">{m.landing_whoami_questions_hub_link()}</a>
        {m.landing_whoami_questions_copy_after()}
      </p>
    </div>
    <div class="landing-faq__list">
      {#each faqItems as item}
        <details class="faq-card">
          <summary class="font-clash landing-faq__summary">
            {item.question}
          </summary>
          <p class="landing-faq__answer">{item.answer}</p>
        </details>
      {/each}
    </div>
  </section>

  <CtaBand
    kicker={m.landing_home_cta_band_kicker()}
    title={m.landing_home_cta_band_title()}
    artSrc="/images/props/invite-code-tile.png"
  >
    {#snippet actions()}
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
    {/snippet}
  </CtaBand>
</main>

<style>
  .landing-stage {
    padding-bottom: var(--space-16);
  }

  .landing-hero {
    position: relative;
    z-index: 10;
    display: grid;
    width: 100%;
    max-width: 78rem;
    align-items: center;
    gap: var(--space-10);
    margin-inline: auto;
    padding: var(--space-10) clamp(1.5rem, 5vw, 3rem);
  }

  @media (min-width: 1024px) {
    .landing-hero {
      grid-template-columns: 1fr 0.82fr;
      padding-top: var(--space-16);
      padding-bottom: var(--space-16);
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

  .landing-hero__title {
    max-width: 12ch;
  }

  :global(.landing-stage .display-title) {
    font-size: clamp(2.25rem, min(5.2vw, 8.5dvh), 5.5rem);
    line-height: 0.96;
  }

  :global(.landing-stage .display-copy) {
    font-size: clamp(0.92rem, 1.7dvh, 1.08rem);
    line-height: 1.5;
  }

  .landing-actions {
    display: grid;
    gap: 1rem;
    width: 100%;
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

  :global(.landing-hero-scene) {
    justify-self: end;
  }

  .public-kicker--yellow::before {
    background: #f5d75c;
    box-shadow: 0 0 0 4px rgba(245, 215, 92, 0.22);
  }

  .landing-faq {
    position: relative;
    z-index: 10;
    display: grid;
    width: 100%;
    max-width: 78rem;
    gap: var(--space-8);
    margin-inline: auto;
    padding: 0 clamp(1.5rem, 5vw, 3rem) 5rem;
  }

  @media (min-width: 1024px) {
    .landing-faq {
      grid-template-columns: 0.75fr 1fr;
    }
  }

  .landing-faq__intro > * + * {
    margin-top: var(--space-4);
  }

  .landing-faq__copy {
    font-size: var(--text-base);
    line-height: 1.75rem;
    color: #525252;
  }

  .landing-faq__link {
    font-weight: var(--font-semibold);
    color: #0a0a0a;
    text-underline-offset: 4px;
  }

  .landing-faq__link:hover {
    text-decoration: underline;
  }

  .landing-faq__list {
    display: grid;
    gap: var(--space-3);
  }

  .landing-faq__summary {
    cursor: pointer;
    font-size: var(--text-xl);
    font-weight: var(--font-semibold);
    color: #0a0a0a;
  }

  .landing-faq__answer {
    margin-top: var(--space-3);
    font-size: var(--text-sm);
    line-height: 1.5rem;
    color: #525252;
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
