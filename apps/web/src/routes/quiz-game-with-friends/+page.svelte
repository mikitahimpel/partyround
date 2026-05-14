<script lang="ts">
  import { page } from "$app/state";
  import { ArrowRight, Sparkles, Trophy, Users } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { Button } from "$lib/ui/components/button";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";

  const title = $derived(m.landing_quiz_seo_title());
  const description = $derived(m.landing_quiz_seo_description());

  const faqItems = $derived([
    {
      question: m.landing_quiz_faq_q1(),
      answer: m.landing_quiz_faq_a1(),
    },
    {
      question: m.landing_quiz_faq_q2(),
      answer: m.landing_quiz_faq_a2(),
    },
    {
      question: m.landing_quiz_faq_q3(),
      answer: m.landing_quiz_faq_a3(),
    },
  ]);

  const pageSchema = $derived([
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: m.landing_quiz_schema_name(),
      description,
      inLanguage: getLocale(),
      url: new URL("/quiz-game-with-friends", page.url.origin).toString(),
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

<Seo {title} {description} path="/quiz-game-with-friends" jsonLd={pageSchema} />

<main class="public-stage public-stage--landing landing-page">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>PartyRound</span>
    </a>
    <Button variant="ghost" size="sm" href="/online-party-games">{m.landing_quiz_nav_all_games()}</Button>
  </nav>

  <section class="landing-hero">
    <div class="landing-hero__copy">
      <span class="public-kicker">{m.landing_quiz_kicker()}</span>
      <div class="landing-hero__title-stack">
        <h1 class="display-title landing-hero__title">{m.landing_quiz_hero_title()}</h1>
        <p class="display-copy">
          {m.landing_quiz_hero_copy()}
        </p>
      </div>
      <div class="landing-hero__cta-row">
        <Button href="/login" size="lg" class="landing-hero__cta-button">
          {m.landing_quiz_cta_create()}
          <ArrowRight />
        </Button>
        <Button href="/join/DEMO42" size="lg" variant="outline" class="landing-hero__cta-button">
          {m.landing_quiz_cta_join_demo()}
        </Button>
      </div>
    </div>

    <div class="collage-board landing-hero__stage" aria-hidden="true">
      <div class="collage-halo"></div>
      <img
        class="collage-room collage-room--scene collage-room--quiz"
        src="/images/props/quiz-podium-stage.png"
        alt=""
      />
      <div class="landing-room-card">
        <div class="landing-room-card__meta">
          <span><i></i> {m.landing_quiz_card_meta_label()}</span>
          <span>{m.landing_quiz_card_meta_round()}</span>
        </div>
        <strong>{m.landing_quiz_card_headline()}</strong>
        <div class="landing-room-card__players">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <em>{m.landing_quiz_card_players_caption({ count: 4 })}</em>
        </div>
      </div>
    </div>
  </section>

  <section class="landing-features">
    <article class="story-card">
      <Sparkles class="landing-features__icon" />
      <h2 class="font-clash landing-features__title">{m.landing_quiz_feature1_title()}</h2>
      <p class="landing-features__copy">
        {m.landing_quiz_feature1_copy()}
      </p>
    </article>
    <article class="story-card">
      <Users class="landing-features__icon" />
      <h2 class="font-clash landing-features__title">{m.landing_quiz_feature2_title()}</h2>
      <p class="landing-features__copy">
        {m.landing_quiz_feature2_copy()}
      </p>
    </article>
    <article class="story-card">
      <Trophy class="landing-features__icon" />
      <h2 class="font-clash landing-features__title">{m.landing_quiz_feature3_title()}</h2>
      <p class="landing-features__copy">
        {m.landing_quiz_feature3_copy()}
      </p>
    </article>
  </section>

  <section class="landing-faq">
    <div class="landing-faq__intro">
      <span class="public-kicker">{m.landing_quiz_questions_kicker()}</span>
      <h2 class="font-clash landing-faq__title">
        {m.landing_quiz_questions_title()}
      </h2>
      <p class="landing-faq__copy">
        {m.landing_quiz_questions_copy_before()}
        <a href="/online-party-games" class="landing-faq__link">{m.landing_quiz_questions_hub_link()}</a>
        {m.landing_quiz_questions_copy_after()}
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
</main>

<style>
  .landing-page {
    padding-left: var(--space-4);
    padding-right: var(--space-4);
    padding-bottom: var(--space-16);
  }
  .landing-hero {
    position: relative;
    z-index: 10;
    margin-left: auto;
    margin-right: auto;
    display: grid;
    width: 100%;
    max-width: 72rem;
    align-items: center;
    gap: var(--space-10);
    padding-top: var(--space-10);
    padding-bottom: var(--space-10);
  }
  @media (min-width: 1024px) {
    .landing-hero {
      grid-template-columns: 1fr 0.82fr;
      padding-top: var(--space-16);
      padding-bottom: var(--space-16);
    }
  }
  .landing-hero__copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-7);
  }
  .landing-hero__title-stack > * + * {
    margin-top: var(--space-5);
  }
  .landing-hero__title {
    max-width: 10ch;
  }
  .landing-hero__cta-row {
    display: flex;
    width: 100%;
    flex-direction: column;
    gap: var(--space-3);
  }
  @media (min-width: 640px) {
    .landing-hero__cta-row {
      width: auto;
      flex-direction: row;
    }
  }
  :global(.landing-hero__cta-button) {
    width: 100%;
  }
  @media (min-width: 640px) {
    :global(.landing-hero__cta-button) {
      width: auto;
    }
  }
  .landing-hero__stage {
    min-height: 24rem;
  }

  .landing-features {
    position: relative;
    z-index: 10;
    margin-left: auto;
    margin-right: auto;
    display: grid;
    width: 100%;
    max-width: 72rem;
    gap: var(--space-4);
    padding-top: var(--space-8);
    padding-bottom: var(--space-8);
  }
  @media (min-width: 768px) {
    .landing-features {
      grid-template-columns: repeat(3, 1fr);
    }
  }
  :global(.landing-features__icon) {
    margin-bottom: var(--space-4);
    width: var(--space-5);
    height: var(--space-5);
    color: #0a0a0a;
  }
  .landing-features__title {
    font-size: var(--text-2xl);
    font-weight: var(--font-semibold);
    line-height: var(--leading-tight);
  }
  .landing-features__copy {
    margin-top: var(--space-3);
    font-size: var(--text-sm);
    line-height: 1.5rem;
    color: #525252;
  }

  .landing-faq {
    position: relative;
    z-index: 10;
    margin-left: auto;
    margin-right: auto;
    display: grid;
    width: 100%;
    max-width: 72rem;
    gap: var(--space-8);
    padding-top: var(--space-10);
    padding-bottom: var(--space-10);
  }
  @media (min-width: 1024px) {
    .landing-faq {
      grid-template-columns: 0.75fr 1fr;
    }
  }
  .landing-faq__intro > * + * {
    margin-top: var(--space-4);
  }
  .landing-faq__title {
    font-size: var(--text-4xl);
    font-weight: var(--font-semibold);
    line-height: var(--leading-tight);
    color: #0a0a0a;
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

  .collage-room--quiz {
    right: -4%;
    bottom: -14%;
    width: 112%;
  }

  @media (min-width: 1024px) {
    .collage-board .collage-room--quiz {
      top: clamp(-1.6rem, -2vw, -0.9rem);
      right: -7%;
      bottom: auto;
      width: min(121%, 50rem);
    }
  }
</style>
