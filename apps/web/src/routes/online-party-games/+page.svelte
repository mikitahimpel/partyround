<script lang="ts">
  import { page } from "$app/state";
  import { ArrowRight, Gamepad2, Link, Sparkles, Users } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { Button } from "$lib/ui/components/button";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";

  const title = $derived(m.landing_partygames_seo_title());
  const description = $derived(m.landing_partygames_seo_description());

  const faqItems = $derived([
    {
      question: m.landing_partygames_faq_q1(),
      answer: m.landing_partygames_faq_a1(),
    },
    {
      question: m.landing_partygames_faq_q2(),
      answer: m.landing_partygames_faq_a2(),
    },
    {
      question: m.landing_partygames_faq_q3(),
      answer: m.landing_partygames_faq_a3(),
    },
  ]);

  const pageSchema = $derived([
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: m.landing_partygames_schema_name(),
      description,
      inLanguage: getLocale(),
      url: new URL("/online-party-games", page.url.origin).toString(),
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

<Seo {title} {description} path="/online-party-games" jsonLd={pageSchema} />

<main class="public-stage public-stage--landing partygames-stage">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>PartyRound</span>
    </a>
    <div class="partygames-nav__actions">
      <Button variant="ghost" size="sm" href="/login">{m.landing_partygames_nav_sign_in()}</Button>
      <Button variant="ghost" size="sm" href="/join/DEMO42">{m.landing_partygames_nav_join_demo()}</Button>
    </div>
  </nav>

  <section class="partygames-hero">
    <div class="partygames-hero__copy">
      <span class="public-kicker">{m.landing_partygames_kicker()}</span>
      <div class="partygames-hero__lede">
        <h1 class="display-title partygames-hero__title">{m.landing_partygames_hero_title()}</h1>
        <p class="display-copy">
          {m.landing_partygames_hero_copy()}
        </p>
      </div>

      <div class="partygames-hero__ctas">
        <Button href="/login" size="lg" class="partygames-hero__cta">
          {m.landing_partygames_cta_create()}
          <ArrowRight />
        </Button>
        <Button href="/join/DEMO42" size="lg" variant="outline" class="partygames-hero__cta">
          {m.landing_partygames_cta_demo()}
        </Button>
      </div>
    </div>

    <div class="collage-board collage-board--scene-card partygames-hero__art" aria-hidden="true">
      <div class="collage-halo"></div>
      <img
        class="collage-room collage-room--scene collage-room--lobby"
        src="/images/props/lobby-invite-stage.png"
        alt=""
      />
      <div class="landing-room-card">
        <div class="landing-room-card__meta">
          <span><i></i> {m.landing_partygames_card_meta_label()}</span>
          <span>{m.landing_partygames_card_meta_status()}</span>
        </div>
        <strong>{m.landing_partygames_card_headline()}</strong>
        <div class="landing-room-card__players">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <em>{m.landing_partygames_card_players_caption({ count: 4 })}</em>
        </div>
      </div>
    </div>
  </section>

  <section class="partygames-features">
    <article class="story-card">
      <Link class="partygames-feature__icon" />
      <h2 class="font-clash partygames-feature__title">{m.landing_partygames_feature1_title()}</h2>
      <p class="partygames-feature__copy">
        {m.landing_partygames_feature1_copy()}
      </p>
    </article>
    <article class="story-card">
      <Gamepad2 class="partygames-feature__icon" />
      <h2 class="font-clash partygames-feature__title">{m.landing_partygames_feature2_title()}</h2>
      <p class="partygames-feature__copy">
        {m.landing_partygames_feature2_copy_before()}
        <a href="/who-am-i-game-online" class="partygames-feature__link">{m.landing_partygames_feature2_link_whoami()}</a>{m.landing_partygames_feature2_copy_middle()}
        <a href="/quiz-game-with-friends" class="partygames-feature__link">{m.landing_partygames_feature2_link_quiz()}</a>{m.landing_partygames_feature2_copy_after()}
      </p>
    </article>
    <article class="story-card">
      <Users class="partygames-feature__icon" />
      <h2 class="font-clash partygames-feature__title">{m.landing_partygames_feature3_title()}</h2>
      <p class="partygames-feature__copy">
        {m.landing_partygames_feature3_copy()}
      </p>
    </article>
  </section>

  <section class="partygames-why">
    <div class="partygames-why__intro">
      <span class="public-kicker">{m.landing_partygames_why_kicker()}</span>
      <h2 class="font-clash partygames-why__title">
        {m.landing_partygames_why_title()}
      </h2>
      <p class="partygames-why__copy">
        {m.landing_partygames_why_copy()}
      </p>
    </div>

    <div class="partygames-faq">
      {#each faqItems as item}
        <details class="faq-card">
          <summary class="partygames-faq__summary font-clash">
            {item.question}
          </summary>
          <p class="partygames-faq__answer">{item.answer}</p>
        </details>
      {/each}
    </div>
  </section>

  <section class="cta-band partygames-ctaband">
    <div>
      <Sparkles class="partygames-ctaband__icon" />
      <h2 class="font-clash partygames-ctaband__title">{m.landing_partygames_cta_band_title()}</h2>
      <p class="partygames-ctaband__copy">
        {m.landing_partygames_cta_band_copy()}
      </p>
    </div>
    <Button href="/login" size="lg" variant="secondary" class="partygames-ctaband__button">
      {m.landing_partygames_cta_band_button()}
      <ArrowRight />
    </Button>
  </section>
</main>

<style>
  .partygames-stage {
    padding-left: var(--space-4);
    padding-right: var(--space-4);
    padding-bottom: var(--space-16);
  }

  .partygames-nav__actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  /* Hero */
  .partygames-hero {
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
    .partygames-hero {
      grid-template-columns: 1fr 0.82fr;
      padding-top: var(--space-16);
      padding-bottom: var(--space-16);
    }
  }
  .partygames-hero__copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-7);
  }
  .partygames-hero__lede > * + * {
    margin-top: var(--space-5);
  }
  .partygames-hero__title {
    max-width: 10ch;
  }
  .partygames-hero__ctas {
    display: flex;
    width: 100%;
    flex-direction: column;
    gap: var(--space-3);
  }
  @media (min-width: 640px) {
    .partygames-hero__ctas {
      width: auto;
      flex-direction: row;
    }
  }
  :global(.partygames-hero__cta) {
    width: 100%;
  }
  @media (min-width: 640px) {
    :global(.partygames-hero__cta) {
      width: auto;
    }
  }
  .partygames-hero__art {
    min-height: 24rem;
  }

  /* Features */
  .partygames-features {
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
    .partygames-features {
      grid-template-columns: repeat(3, 1fr);
    }
  }
  :global(.partygames-feature__icon) {
    margin-bottom: var(--space-4);
    width: var(--space-5);
    height: var(--space-5);
    color: #0a0a0a;
  }
  .partygames-feature__title {
    font-size: var(--text-2xl);
    font-weight: var(--font-semibold);
    line-height: var(--leading-tight);
  }
  .partygames-feature__copy {
    margin-top: var(--space-3);
    font-size: var(--text-sm);
    line-height: 1.5rem;
    color: #525252;
  }
  .partygames-feature__link {
    font-weight: var(--font-semibold);
    color: #0a0a0a;
    text-underline-offset: 4px;
  }
  .partygames-feature__link:hover {
    text-decoration: underline;
  }

  /* Why / FAQ */
  .partygames-why {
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
    .partygames-why {
      grid-template-columns: 0.75fr 1fr;
    }
  }
  .partygames-why__intro > * + * {
    margin-top: var(--space-4);
  }
  .partygames-why__title {
    font-size: var(--text-4xl);
    font-weight: var(--font-semibold);
    line-height: var(--leading-tight);
    color: #0a0a0a;
  }
  .partygames-why__copy {
    font-size: var(--text-base);
    line-height: 1.75rem;
    color: #525252;
  }

  .partygames-faq {
    display: grid;
    gap: var(--space-3);
  }
  .partygames-faq__summary {
    cursor: pointer;
    font-size: var(--text-xl);
    font-weight: var(--font-semibold);
    color: #0a0a0a;
  }
  .partygames-faq__answer {
    margin-top: var(--space-3);
    font-size: var(--text-sm);
    line-height: 1.5rem;
    color: #525252;
  }

  .cta-band {
    position: relative;
    z-index: 10;
    overflow: hidden;
    color: #fff;
    background:
      radial-gradient(circle at 88% 24%, rgba(245, 215, 92, 0.16), transparent 13rem),
      radial-gradient(circle at 12% 20%, rgba(35, 183, 210, 0.16), transparent 12rem),
      linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 0.5rem;
    box-shadow:
      0 24px 70px rgba(16, 16, 20, 0.18),
      inset 0 1px 0 rgba(255, 255, 255, 0.13);
  }

  .cta-band::before {
    position: absolute;
    inset: 0 0 auto;
    height: 3px;
    pointer-events: none;
    content: "";
    background: linear-gradient(90deg, #23b7d2, #7a5cff 38%, #ff6a3d 72%, #f5d75c);
  }

  /* CTA band */
  .partygames-ctaband {
    margin-left: auto;
    margin-right: auto;
    display: flex;
    width: 100%;
    max-width: 72rem;
    flex-direction: column;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-5);
    padding: var(--space-6);
  }
  @media (min-width: 640px) {
    .partygames-ctaband {
      flex-direction: row;
      align-items: center;
    }
  }
  :global(.partygames-ctaband__icon) {
    margin-bottom: var(--space-3);
    width: var(--space-5);
    height: var(--space-5);
    color: #f5d75c;
  }
  .partygames-ctaband__title {
    font-size: var(--text-3xl);
    font-weight: var(--font-semibold);
    line-height: var(--leading-tight);
  }
  .partygames-ctaband__copy {
    margin-top: var(--space-2);
    max-width: 42rem;
    font-size: var(--text-sm);
    line-height: 1.5rem;
    color: rgb(255 255 255 / 0.7);
  }
  :global(.partygames-ctaband__button) {
    width: 100%;
  }
  @media (min-width: 640px) {
    :global(.partygames-ctaband__button) {
      width: auto;
    }
  }
</style>
