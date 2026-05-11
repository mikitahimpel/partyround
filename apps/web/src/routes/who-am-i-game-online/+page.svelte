<script lang="ts">
  import { page } from "$app/state";
  import { ArrowRight, Sparkles, Users } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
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

<main class="public-stage public-stage--landing px-4 pb-16">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>PartyRound</span>
    </a>
    <Button variant="ghost" size="sm" href="/online-party-games">{m.landing_whoami_nav_all_games()}</Button>
  </nav>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-10 py-10 lg:grid-cols-[1fr_0.82fr] lg:py-16">
    <div class="flex flex-col items-start gap-7">
      <span class="public-kicker">{m.landing_whoami_kicker()}</span>
      <div class="space-y-5">
        <h1 class="display-title max-w-[10ch]">{m.landing_whoami_hero_title()}</h1>
        <p class="display-copy">
          {m.landing_whoami_hero_copy()}
        </p>
      </div>
      <div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button href="/login" size="lg" class="w-full sm:w-auto">
          {m.landing_whoami_cta_create()}
          <ArrowRight />
        </Button>
        <Button href="/join/DEMO42" size="lg" variant="outline" class="w-full sm:w-auto">
          {m.landing_whoami_cta_join_demo()}
        </Button>
      </div>
    </div>

    <div class="collage-board collage-board--scene-card min-h-[24rem]" aria-hidden="true">
      <div class="collage-halo"></div>
      <img
        class="collage-room collage-room--scene collage-room--who"
        src="/images/props/who-am-i-stage.png"
        alt=""
      />
      <div class="landing-room-card">
        <div class="landing-room-card__meta">
          <span><i></i> {m.landing_whoami_card_meta_label()}</span>
          <span>{m.landing_whoami_card_meta_round()}</span>
        </div>
        <strong>{m.landing_whoami_card_headline()}</strong>
        <div class="landing-room-card__players">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <em>{m.landing_whoami_card_players_caption({ count: 4 })}</em>
        </div>
      </div>
    </div>
  </section>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl gap-4 py-8 md:grid-cols-3">
    <article class="story-card">
      <Sparkles class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">{m.landing_whoami_feature1_title()}</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        {m.landing_whoami_feature1_copy()}
      </p>
    </article>
    <article class="story-card">
      <Users class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">{m.landing_whoami_feature2_title()}</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        {m.landing_whoami_feature2_copy()}
      </p>
    </article>
    <article class="story-card">
      <ArrowRight class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">{m.landing_whoami_feature3_title()}</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        {m.landing_whoami_feature3_copy()}
      </p>
    </article>
  </section>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl gap-8 py-10 lg:grid-cols-[0.75fr_1fr]">
    <div class="space-y-4">
      <span class="public-kicker">{m.landing_whoami_questions_kicker()}</span>
      <h2 class="font-clash text-4xl font-semibold leading-tight text-neutral-950">
        {m.landing_whoami_questions_title()}
      </h2>
      <p class="text-base leading-7 text-neutral-600">
        {m.landing_whoami_questions_copy_before()}
        <a href="/online-party-games" class="font-semibold text-neutral-950 underline-offset-4 hover:underline">{m.landing_whoami_questions_hub_link()}</a>
        {m.landing_whoami_questions_copy_after()}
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
</main>
