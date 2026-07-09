<script lang="ts">
  import { page } from "$app/state";
  import { ArrowRight, Gamepad2, Link, Users } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import {
    BrandLockup,
    DisplayCopy,
    DisplayTitle,
    PublicKicker,
    PublicNav,
    PublicStage,
  } from "$lib/components/layout";
  import { CtaBand, FaqCard, LiveRoomChip, SceneCard } from "$lib/modules/landing";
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
      <Button variant="outline" size="sm" href="/login">{m.landing_partygames_nav_sign_in()}</Button>
      <Button size="sm" href="/signup">{m.landing_partygames_cta_create()}</Button>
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
        <Button href="/signup" size="lg" class="partygames-hero__cta">
          {m.landing_partygames_cta_create()}
          <ArrowRight />
        </Button>
        <Button href="/who-am-i-game-online" size="lg" variant="outline" class="partygames-hero__cta">
          {m.landing_partygames_cta_explore()}
        </Button>
      </div>
    </div>

    <SceneCard src="/images/props/lobby-invite-stage.png" class="partygames-hero__scene">
      <LiveRoomChip
        status="live"
        statusLabel={m.landing_room_preview_status()}
        round={m.landing_room_preview_round()}
        code={m.landing_partygames_card_headline()}
        playerCount={4}
        joinedLabel={m.landing_room_preview_players({ count: 4 })}
      />
    </SceneCard>
  </section>

  <section class="partygames-features">
    <article class="story-card">
      <Link class="partygames-feature__icon" />
      <h3 class="font-clash partygames-feature__title">{m.landing_partygames_feature1_title()}</h3>
      <p class="partygames-feature__copy">
        {m.landing_partygames_feature1_copy()}
      </p>
    </article>
    <article class="story-card">
      <Gamepad2 class="partygames-feature__icon" />
      <h3 class="font-clash partygames-feature__title">{m.landing_partygames_feature2_title()}</h3>
      <p class="partygames-feature__copy">
        {m.landing_partygames_feature2_copy_before()}
        <a href="/who-am-i-game-online" class="partygames-feature__link">{m.landing_partygames_feature2_link_whoami()}</a>{m.landing_partygames_feature2_copy_middle()}
        <a href="/quiz-game-with-friends" class="partygames-feature__link">{m.landing_partygames_feature2_link_quiz()}</a>{m.landing_partygames_feature2_copy_after()}
      </p>
    </article>
    <article class="story-card">
      <Users class="partygames-feature__icon" />
      <h3 class="font-clash partygames-feature__title">{m.landing_partygames_feature3_title()}</h3>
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

  <CtaBand
    kicker={m.landing_partygames_cta_band_kicker()}
    title={m.landing_partygames_cta_band_title()}
    copy={m.landing_partygames_cta_band_copy()}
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
        {m.landing_partygames_cta_band_button()}
        <ArrowRight />
      </Button>
    {/snippet}
  </CtaBand>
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
  :global(.partygames-hero__scene) {
    width: 100%;
    justify-self: stretch;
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
    color: rgba(16, 16, 20, 0.55);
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
    align-items: start;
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
    color: rgba(16, 16, 20, 0.55);
  }

  .partygames-faq {
    display: grid;
    align-content: start;
    gap: var(--space-3);
  }
  :global(.partygames-faq__summary) {
    cursor: pointer;
    font-size: clamp(1rem, 1.5vw, 1.25rem);
    font-weight: var(--font-semibold);
    line-height: 1.2;
    color: #0a0a0a;
  }
  :global(.partygames-faq__answer) {
    margin: 0;
    font-size: var(--text-sm);
    line-height: 1.5rem;
    color: rgba(16, 16, 20, 0.55);
  }
</style>
