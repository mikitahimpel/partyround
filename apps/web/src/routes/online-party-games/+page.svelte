<script lang="ts">
  import { page } from "$app/state";
  import { ArrowRight, Gamepad2, Link, Sparkles, Users } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import {
    BrandLockup,
    DisplayCopy,
    DisplayTitle,
    PublicKicker,
    PublicNav,
    PublicStage,
  } from "$lib/components/layout";
  import { FaqCard } from "$lib/modules/landing";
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

<PublicStage variant="landing" class="partygames-stage">
  <PublicNav>
    <BrandLockup />
    <div class="partygames-nav__actions">
      <Button variant="ghost" size="sm" href="/login">{m.landing_partygames_nav_sign_in()}</Button>
      <Button variant="ghost" size="sm" href="/join/DEMO42">{m.landing_partygames_nav_join_demo()}</Button>
    </div>
  </PublicNav>

  <section class="partygames-hero">
    <div class="partygames-hero__copy">
      <PublicKicker>{m.landing_partygames_kicker()}</PublicKicker>
      <div class="partygames-hero__lede">
        <DisplayTitle class="partygames-hero__title">{m.landing_partygames_hero_title()}</DisplayTitle>
        <DisplayCopy>
          {m.landing_partygames_hero_copy()}
        </DisplayCopy>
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
      <PublicKicker>{m.landing_partygames_why_kicker()}</PublicKicker>
      <h2 class="font-clash partygames-why__title">
        {m.landing_partygames_why_title()}
      </h2>
      <p class="partygames-why__copy">
        {m.landing_partygames_why_copy()}
      </p>
    </div>

    <div class="partygames-faq">
      {#each faqItems as item}
        <FaqCard question={item.question} summaryClass="partygames-faq__summary font-clash">
          <p class="partygames-faq__answer">{item.answer}</p>
        </FaqCard>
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
</PublicStage>

<style>
  :global(.partygames-stage) {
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
  .partygames-hero__lede > :global(* + *) {
    margin-top: var(--space-5);
  }
  :global(.partygames-hero__title) {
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

  /* Collage hero art */
  .collage-board {
    position: relative;
    min-height: min(48vw, 35rem);
    overflow: hidden;
    background:
      radial-gradient(circle at 62% 44%, rgba(35, 183, 210, 0.24), transparent 17rem),
      radial-gradient(circle at 20% 22%, rgba(255, 106, 61, 0.18), transparent 15rem),
      radial-gradient(circle at 76% 78%, rgba(245, 215, 92, 0.1), transparent 14rem),
      linear-gradient(145deg, #19191d 0%, #0f1013 58%, #07080a 100%);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow:
      0 28px 80px rgba(16, 16, 20, 0.14),
      inset 0 1px 0 rgba(255, 255, 255, 0.14);
  }

  .collage-board::before {
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
    content: "";
    background:
      linear-gradient(90deg, rgba(7, 8, 10, 0.22), transparent 42%),
      linear-gradient(180deg, rgba(255, 255, 255, 0.05), transparent 34%);
    mix-blend-mode: normal;
  }

  .collage-board::after {
    position: absolute;
    right: 4%;
    bottom: 5%;
    z-index: -1;
    width: min(72%, 35rem);
    height: 12%;
    content: "";
    background: radial-gradient(ellipse, rgba(16, 16, 20, 0.16), transparent 68%);
    filter: blur(14px);
  }

  .collage-halo {
    position: absolute;
    inset: 8% 7% 12% 19%;
    background:
      linear-gradient(135deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.025)),
      radial-gradient(circle at 22% 18%, rgba(255, 106, 61, 0.16), transparent 16rem),
      radial-gradient(circle at 78% 24%, rgba(35, 183, 210, 0.2), transparent 18rem);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 45% 55% 50% 50%;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
    transform: rotate(-9deg);
  }

  .collage-room {
    position: absolute;
    right: -19%;
    bottom: -26%;
    width: min(118%, 46rem);
    opacity: 0.82;
    filter: brightness(0.78) saturate(0.82) contrast(1.12) hue-rotate(178deg)
      drop-shadow(0 24px 48px rgba(0, 0, 0, 0.32));
    mask-image:
      linear-gradient(180deg, transparent 0%, #000 9%, #000 82%, transparent 100%),
      radial-gradient(ellipse at 58% 60%, #000 0 58%, transparent 78%);
  }

  .collage-room--scene {
    right: -5%;
    bottom: -14%;
    width: 112%;
    opacity: 0.9;
    filter: brightness(0.86) saturate(0.94) contrast(1.08)
      drop-shadow(0 24px 46px rgba(0, 0, 0, 0.32));
    mask-image:
      linear-gradient(180deg, transparent 0%, #000 7%, #000 86%, transparent 100%),
      radial-gradient(ellipse at 52% 56%, #000 0 64%, transparent 82%);
  }

  .collage-room--lobby {
    right: -8%;
    bottom: -16%;
    width: 118%;
  }

  @media (min-width: 1024px) {
    .collage-board--scene-card .collage-halo {
      display: none;
    }

    .collage-board--scene-card .collage-room--scene {
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 52%;
      opacity: 1;
      filter: brightness(0.98) saturate(1.04) contrast(1.02);
      mask-image: none;
    }

    .collage-board--scene-card .collage-room--lobby {
      object-position: center 56%;
    }

    .collage-board--scene-card::before {
      background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.06), transparent 26%),
        linear-gradient(90deg, rgba(7, 8, 10, 0.08), transparent 42%);
    }
  }

  @media (max-width: 1023px) {
    .collage-board {
      min-height: 24rem;
    }
  }

  @media (max-width: 640px) {
    .collage-board {
      min-height: 18rem;
    }

    .collage-room {
      right: -16%;
      bottom: -10%;
      width: min(112%, 28rem);
    }

    .collage-room--scene {
      right: -5%;
      bottom: -13%;
      width: 112%;
    }

    .collage-room--lobby {
      right: 50%;
      bottom: -24%;
      width: min(128%, 31rem);
      transform: translateX(50%);
    }
  }

  /* Live room chip overlay (inside the collage hero) */
  .landing-room-card {
    position: absolute;
    right: 1.25rem;
    bottom: 1.25rem;
    display: grid;
    z-index: 4;
    min-width: 12.25rem;
    gap: 0.62rem;
    padding: 0.95rem;
    color: #fff;
    background:
      radial-gradient(circle at 10% 10%, rgba(35, 183, 210, 0.14), transparent 9rem),
      linear-gradient(180deg, rgba(255, 255, 255, 0.075), rgba(255, 255, 255, 0.025)),
      rgba(10, 10, 12, 0.9);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: var(--radius);
    box-shadow:
      0 20px 48px rgba(0, 0, 0, 0.34),
      inset 0 1px 0 rgba(255, 255, 255, 0.12);
    backdrop-filter: blur(22px);
  }

  .landing-room-card__meta,
  .landing-room-card__players {
    display: flex;
    align-items: center;
  }

  .landing-room-card__meta {
    justify-content: space-between;
    gap: 1rem;
  }

  .landing-room-card__meta span {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    color: rgba(255, 255, 255, 0.62);
    font-size: 0.62rem;
    font-weight: 780;
    text-transform: uppercase;
    letter-spacing: 0;
  }

  .landing-room-card__meta i {
    width: 0.42rem;
    height: 0.42rem;
    background: #ff6a3d;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(255, 106, 61, 0.16);
  }

  .landing-room-card strong {
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 2.2rem;
    font-weight: 680;
    line-height: 0.88;
    letter-spacing: 0;
  }

  .landing-room-card__players {
    gap: 0.34rem;
  }

  .landing-room-card__players span {
    width: 1.15rem;
    height: 1.15rem;
    border: 2px solid #101014;
    border-radius: 999px;
    background: #23b7d2;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.18);
  }

  .landing-room-card__players span:nth-child(2) {
    margin-left: -0.52rem;
    background: #ff6a3d;
  }

  .landing-room-card__players span:nth-child(3) {
    margin-left: -0.52rem;
    background: #f5d75c;
  }

  .landing-room-card__players span:nth-child(4) {
    margin-left: -0.52rem;
    background: #fff4da;
  }

  .landing-room-card__players em {
    margin-left: 0.24rem;
    color: rgba(255, 255, 255, 0.54);
    font-size: 0.72rem;
    font-style: normal;
    font-weight: 780;
  }

  @media (max-width: 640px) {
    .landing-room-card {
      right: 0.75rem;
      bottom: 0.75rem;
      min-width: 8.5rem;
      padding: 0.7rem 0.78rem;
    }

    .landing-room-card strong {
      font-size: 1.25rem;
    }
  }

  /* Features */
  .story-card {
    position: relative;
    overflow: hidden;
    padding: 1.25rem;
    background:
      radial-gradient(circle at 100% 0%, rgba(35, 183, 210, 0.08), transparent 9rem),
      linear-gradient(180deg, rgba(255, 255, 255, 0.82), rgba(255, 255, 255, 0.62)),
      rgba(255, 255, 255, 0.72);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow:
      0 18px 46px rgba(16, 16, 20, 0.075),
      inset 0 1px 0 rgba(255, 255, 255, 0.74);
    backdrop-filter: blur(18px);
  }

  .story-card :global(svg) {
    color: #101014;
  }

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
  :global(.partygames-faq__summary) {
    cursor: pointer;
    font-size: var(--text-xl);
    font-weight: var(--font-semibold);
    color: #0a0a0a;
  }
  :global(.partygames-faq__answer) {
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
    border-radius: var(--radius);
    box-shadow:
      0 24px 70px rgba(16, 16, 20, 0.18),
      inset 0 1px 0 rgba(255, 255, 255, 0.13);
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
