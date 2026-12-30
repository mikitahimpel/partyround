<script lang="ts">
  import { localeHref } from "$lib/core";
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
    RulesSection,
    SceneCard,
    webPageSchema,
  } from "$lib/modules/landing";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";

  const PATH = "/quiz-game-with-friends";

  const title = $derived(m.landing_quiz_seo_title());
  const description = $derived(m.landing_quiz_seo_description());

  const faqItems = $derived([
    { question: m.landing_quiz_faq_q1(), answer: m.landing_quiz_faq_a1() },
    { question: m.landing_quiz_faq_q2(), answer: m.landing_quiz_faq_a2() },
    { question: m.landing_quiz_faq_q3(), answer: m.landing_quiz_faq_a3() },
  ]);

  const steps = $derived([
    {
      title: m.landing_quiz_feature1_title(),
      copy: m.landing_quiz_feature1_copy(),
      image: "/images/props/question-card-stack.png",
      webpImage: "/images/props/question-card-stack.webp",
    },
    {
      title: m.landing_quiz_feature2_title(),
      copy: m.landing_quiz_feature2_copy(),
      image: "/images/props/lobby-invite-stage.png",
    },
    {
      title: m.landing_quiz_feature3_title(),
      copy: m.landing_quiz_feature3_copy(),
      image: "/images/props/quiz-podium-stage-cutout.png",
    },
  ]);

  const pageSchema = $derived([
    webPageSchema(page.url.origin, PATH, m.landing_quiz_schema_name(), description),
    faqPageSchema(faqItems),
  ]);
</script>

<Seo {title} {description} path={PATH} jsonLd={pageSchema} />

<PublicStage variant="landing">
  <PageHero
    mark="quiz"
    kicker={m.landing_quiz_kicker()}
    title={m.landing_quiz_hero_title()}
    copy={m.landing_quiz_hero_copy()}
  >
    {#snippet actions()}
      <Button href={localeHref("/signup")} size="lg" rel="nofollow">
        {m.landing_quiz_cta_create()}
        <ArrowRight />
      </Button>
      <Button href={localeHref("/online-party-games")} size="lg" variant="outline">
        {m.landing_quiz_nav_all_games()}
      </Button>
    {/snippet}
    {#snippet scene()}
      <SceneCard src="/images/props/quiz-podium-stage-cutout.png" loading="eager">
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
    title={m.landing_quiz_questions_title()}
    {steps}
  />

  <RulesSection gameId="quiz" />

  <FaqSection kicker={m.landing_quiz_questions_kicker()} items={faqItems}>
    {#snippet copy()}
      {m.landing_quiz_questions_copy_before()}
      <a href={localeHref("/online-party-games")}>{m.landing_quiz_questions_hub_link()}</a
      >{m.landing_quiz_questions_copy_after()}
    {/snippet}
  </FaqSection>

  <CtaBand
    kicker={m.landing_home_cta_band_kicker()}
    title={m.landing_home_cta_band_title()}
    artSrc="/images/props/invite-code-tile-cutout.png"
    artWebpSrc="/images/props/invite-code-tile-cutout.webp"
    artWidth="914"
    artHeight="680"
  >
    {#snippet actions()}
      <Button href={localeHref("/signup")} size="lg" rel="nofollow">
        {m.landing_home_cta_band_open_room()}
      </Button>
      <Button href={localeHref("/login")} size="lg" variant="outline" rel="nofollow">
        {m.landing_home_cta_band_sign_in()}
        <ArrowRight />
      </Button>
    {/snippet}
  </CtaBand>
</PublicStage>
