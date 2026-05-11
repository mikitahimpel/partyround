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

<main class="public-stage public-stage--landing px-4 pb-16">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>PartyRound</span>
    </a>
    <div class="flex items-center gap-2">
      <Button variant="ghost" size="sm" href="/login">{m.landing_partygames_nav_sign_in()}</Button>
      <Button variant="ghost" size="sm" href="/join/DEMO42">{m.landing_partygames_nav_join_demo()}</Button>
    </div>
  </nav>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-10 py-10 lg:grid-cols-[1fr_0.82fr] lg:py-16">
    <div class="flex flex-col items-start gap-7">
      <span class="public-kicker">{m.landing_partygames_kicker()}</span>
      <div class="space-y-5">
        <h1 class="display-title max-w-[10ch]">{m.landing_partygames_hero_title()}</h1>
        <p class="display-copy">
          {m.landing_partygames_hero_copy()}
        </p>
      </div>

      <div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button href="/login" size="lg" class="w-full sm:w-auto">
          {m.landing_partygames_cta_create()}
          <ArrowRight />
        </Button>
        <Button href="/join/DEMO42" size="lg" variant="outline" class="w-full sm:w-auto">
          {m.landing_partygames_cta_demo()}
        </Button>
      </div>
    </div>

    <div class="collage-board collage-board--scene-card min-h-[24rem]" aria-hidden="true">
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

  <section class="relative z-10 mx-auto grid w-full max-w-6xl gap-4 py-8 md:grid-cols-3">
    <article class="story-card">
      <Link class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">{m.landing_partygames_feature1_title()}</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        {m.landing_partygames_feature1_copy()}
      </p>
    </article>
    <article class="story-card">
      <Gamepad2 class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">{m.landing_partygames_feature2_title()}</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        {m.landing_partygames_feature2_copy_before()}
        <a href="/who-am-i-game-online" class="font-semibold text-neutral-950 underline-offset-4 hover:underline">{m.landing_partygames_feature2_link_whoami()}</a>{m.landing_partygames_feature2_copy_middle()}
        <a href="/quiz-game-with-friends" class="font-semibold text-neutral-950 underline-offset-4 hover:underline">{m.landing_partygames_feature2_link_quiz()}</a>{m.landing_partygames_feature2_copy_after()}
      </p>
    </article>
    <article class="story-card">
      <Users class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">{m.landing_partygames_feature3_title()}</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        {m.landing_partygames_feature3_copy()}
      </p>
    </article>
  </section>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl gap-8 py-10 lg:grid-cols-[0.75fr_1fr]">
    <div class="space-y-4">
      <span class="public-kicker">{m.landing_partygames_why_kicker()}</span>
      <h2 class="font-clash text-4xl font-semibold leading-tight text-neutral-950">
        {m.landing_partygames_why_title()}
      </h2>
      <p class="text-base leading-7 text-neutral-600">
        {m.landing_partygames_why_copy()}
      </p>
    </div>

    <div class="grid gap-3">
      {#each faqItems as item}
        <details class="faq-card">
          <summary class="cursor-pointer font-clash text-xl font-semibold text-neutral-950">
            {item.question}
          </summary>
          <p class="mt-3 text-sm leading-6 text-neutral-600">{item.answer}</p>
        </details>
      {/each}
    </div>
  </section>

  <section class="cta-band mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center">
    <div>
      <Sparkles class="mb-3 size-5 text-[#f5d75c]" />
      <h2 class="font-clash text-3xl font-semibold leading-tight">{m.landing_partygames_cta_band_title()}</h2>
      <p class="mt-2 max-w-2xl text-sm leading-6 text-white/70">
        {m.landing_partygames_cta_band_copy()}
      </p>
    </div>
    <Button href="/login" size="lg" variant="secondary" class="w-full sm:w-auto">
      {m.landing_partygames_cta_band_button()}
      <ArrowRight />
    </Button>
  </section>
</main>
