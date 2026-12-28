<script lang="ts">
  import { page } from "$app/state";
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import Seo from "$lib/components/seo.svelte";
  import { PublicStage } from "$lib/components/layout";
  import {
    CtaBand,
    FaqSection,
    faqPageSchema,
    HowItPlaysSection,
    LiveRoomChip,
    PageHero,
    SceneCard,
    webPageSchema,
  } from "$lib/modules/landing";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";

  const PATH = "/signal-word-game";

  const title = $derived(m.landing_signal_seo_title());
  const description = $derived(m.landing_signal_seo_description());

  const faqItems = $derived([
    { question: m.landing_signal_faq_q1(), answer: m.landing_signal_faq_a1() },
    { question: m.landing_signal_faq_q2(), answer: m.landing_signal_faq_a2() },
    { question: m.landing_signal_faq_q3(), answer: m.landing_signal_faq_a3() },
  ]);

  const steps = $derived([
    {
      num: "01",
      title: m.landing_signal_feature1_title(),
      copy: m.landing_signal_feature1_copy(),
      image: "/images/props/signal-board.svg",
    },
    {
      num: "02",
      title: m.landing_signal_feature2_title(),
      copy: m.landing_signal_feature2_copy(),
      image: "/images/props/signal-clues.svg",
    },
    {
      num: "03",
      title: m.landing_signal_feature3_title(),
      copy: m.landing_signal_feature3_copy(),
      image: "/images/props/signal-locks.svg",
    },
  ]);

  const pageSchema = $derived([
    webPageSchema(page.url.origin, PATH, m.landing_signal_schema_name(), description),
    faqPageSchema(faqItems),
  ]);
</script>

<Seo {title} {description} path={PATH} jsonLd={pageSchema} />

<PublicStage variant="landing">
  <PageHero
    kicker={m.landing_signal_kicker()}
    title={m.landing_signal_hero_title()}
    copy={m.landing_signal_hero_copy()}
  >
    {#snippet actions()}
      <Button href="/signup" size="lg" rel="nofollow">
        {m.landing_signal_cta_create()}
        <ArrowRight />
      </Button>
      <Button href="/online-party-games" size="lg" variant="outline">
        {m.landing_signal_nav_all_games()}
      </Button>
    {/snippet}
    {#snippet scene()}
      <SceneCard src="/images/props/signal-board.svg" loading="eager">
        <LiveRoomChip
          status="live"
          statusLabel={m.landing_room_preview_status()}
          round={m.landing_room_preview_round()}
          code="DEMO42"
          playerCount={4}
          joinedLabel={m.landing_room_preview_players({ count: 4 })}
        />
      </SceneCard>
    {/snippet}
  </PageHero>

  <HowItPlaysSection
    kicker={m.landing_home_how_kicker()}
    title={m.landing_signal_questions_title()}
    {steps}
  />

  <FaqSection kicker={m.landing_signal_questions_kicker()} items={faqItems}>
    {#snippet copy()}
      {m.landing_signal_questions_copy_before()}
      <a href="/online-party-games">{m.landing_signal_questions_hub_link()}</a>
      {m.landing_signal_questions_copy_after()}
    {/snippet}
  </FaqSection>

  <CtaBand
    kicker={m.landing_home_cta_band_kicker()}
    title={m.landing_home_cta_band_title()}
    artSrc="/images/props/invite-code-tile.png"
    artWebpSrc="/images/props/invite-code-tile.webp"
    artWidth="1536"
    artHeight="1024"
  >
    {#snippet actions()}
      <Button href="/signup" size="lg" rel="nofollow">
        {m.landing_home_cta_band_open_room()}
      </Button>
      <Button href="/login" size="lg" variant="ghost" rel="nofollow">
        {m.landing_home_cta_band_sign_in()}
        <ArrowRight />
      </Button>
    {/snippet}
  </CtaBand>
</PublicStage>
