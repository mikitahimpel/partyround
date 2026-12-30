<script lang="ts">
  import { localeHref } from "$lib/core";
  import { page } from "$app/state";
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import Seo from "$lib/components/seo.svelte";
  import { PublicStage } from "$lib/components/layout";
  import { bidName, boardName, boardPlayers, giftName } from "$lib/modules/game/board/name";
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

  const PATH = "/category-quiz-game";

  const name = $derived(boardName());
  const title = $derived(m.landing_board_seo_title({ name }));
  const description = $derived(m.landing_board_seo_description(boardPlayers));

  const faqItems = $derived([
    { question: m.landing_board_faq_q1(), answer: m.landing_board_faq_a1(boardPlayers) },
    { question: m.landing_board_faq_q2(), answer: m.landing_board_faq_a2() },
    {
      question: m.landing_board_faq_q3(),
      answer: m.landing_board_faq_a3({ gift: giftName(), bid: bidName() }),
    },
  ]);

  const steps = $derived([
    {
      title: m.landing_board_feature1_title(),
      copy: m.landing_board_feature1_copy(),
      image: "/images/props/board-grid.svg",
    },
    {
      title: m.landing_board_feature2_title(),
      copy: m.landing_board_feature2_copy(),
      image: "/images/props/board-question.svg",
    },
    {
      title: m.landing_board_feature3_title(),
      copy: m.landing_board_feature3_copy(),
      image: "/images/props/board-final.svg",
    },
  ]);

  const pageSchema = $derived([
    webPageSchema(page.url.origin, PATH, m.landing_board_schema_name({ name }), description),
    faqPageSchema(faqItems),
  ]);
</script>

<Seo {title} {description} path={PATH} jsonLd={pageSchema} />

<PublicStage variant="landing">
  <PageHero
    mark="board"
    kicker={m.landing_board_kicker(boardPlayers)}
    title={m.landing_board_hero_title()}
    copy={m.landing_board_hero_copy()}
  >
    {#snippet actions()}
      <Button href={localeHref("/signup")} size="lg" rel="nofollow">
        {m.landing_board_cta_create()}
        <ArrowRight />
      </Button>
      <Button href={localeHref("/online-party-games")} size="lg" variant="outline">
        {m.landing_board_nav_all_games()}
      </Button>
    {/snippet}
    {#snippet scene()}
      <SceneCard src="/images/props/board-grid.svg" loading="eager" clearOverlay>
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
    title={m.landing_board_questions_title({ name })}
    {steps}
  />

  <RulesSection gameId="board" />

  <FaqSection kicker={m.landing_board_questions_kicker()} items={faqItems}>
    {#snippet copy()}
      {m.landing_board_questions_copy_before()}
      <a href={localeHref("/online-party-games")}>{m.landing_board_questions_hub_link()}</a
      >{m.landing_board_questions_copy_after()}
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
