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
    FeatureCard,
    FeatureGrid,
    LiveRoomChip,
    ModesSection,
    PageHero,
    SceneCard,
    webPageSchema,
  } from "$lib/modules/landing";
  import { Button } from "@partyround/ui/button";
  import { boardName } from "$lib/modules/game/board/name";
  import * as m from "$lib/paraglide/messages";

  const PATH = "/online-party-games";

  const title = $derived(m.landing_partygames_seo_title());
  const description = $derived(m.landing_partygames_seo_description());

  const faqItems = $derived([
    { question: m.landing_partygames_faq_q1(), answer: m.landing_partygames_faq_a1() },
    { question: m.landing_partygames_faq_q2(), answer: m.landing_partygames_faq_a2() },
    { question: m.landing_partygames_faq_q3(), answer: m.landing_partygames_faq_a3() },
  ]);

  const pageSchema = $derived([
    webPageSchema(page.url.origin, PATH, m.landing_partygames_schema_name(), description),
    faqPageSchema(faqItems),
  ]);
</script>

<Seo {title} {description} path={PATH} jsonLd={pageSchema} />

<PublicStage variant="landing">
  <PageHero
    kicker={m.landing_partygames_kicker()}
    title={m.landing_partygames_hero_title()}
    copy={m.landing_partygames_hero_copy()}
  >
    {#snippet actions()}
      <Button href={localeHref("/signup")} size="lg" rel="nofollow">
        {m.landing_partygames_cta_create()}
        <ArrowRight />
      </Button>
      <Button href={localeHref("/who-am-i-game-online")} size="lg" variant="outline">
        {m.landing_partygames_cta_explore()}
      </Button>
    {/snippet}
    {#snippet scene()}
      <SceneCard src="/images/props/lobby-invite-stage.png" loading="eager">
        <LiveRoomChip
          status="live"
          statusLabel={m.landing_room_preview_status()}
          round={m.landing_room_preview_round()}
          code={m.landing_partygames_card_headline()}
          playerCount={4}
          joinedLabel={m.landing_room_preview_players({ count: 4 })}
        />
      </SceneCard>
    {/snippet}
  </PageHero>

  <FeatureGrid>
    <FeatureCard image="/images/props/invite-code-tile.png" webpImage="/images/props/invite-code-tile.webp" title={m.landing_partygames_feature1_title()}>
      {m.landing_partygames_feature1_copy()}
    </FeatureCard>
    <FeatureCard image="/images/props/mystery-role-token.png" webpImage="/images/props/mystery-role-token.webp" title={m.landing_partygames_feature2_title()}>
      {m.landing_partygames_feature2_copy_before()}
      <a href={localeHref("/who-am-i-game-online")}>{m.landing_partygames_feature2_link_whoami()}</a
      >{m.landing_partygames_feature2_copy_middle()}
      <a href={localeHref("/quiz-game-with-friends")}>{m.landing_partygames_feature2_link_quiz()}</a
      >{m.landing_partygames_feature2_copy_board()}
      <a href={localeHref("/category-quiz-game")}>{m.landing_partygames_feature2_link_board({ name: boardName() })}</a
      >{m.landing_partygames_feature2_copy_after()}
    </FeatureCard>
    <FeatureCard image="/images/props/player-name-token.png" webpImage="/images/props/player-name-token.webp" title={m.landing_partygames_feature3_title()}>
      {m.landing_partygames_feature3_copy()}
    </FeatureCard>
  </FeatureGrid>

  <ModesSection />

  <FaqSection
    kicker={m.landing_partygames_why_kicker()}
    title={m.landing_partygames_why_title()}
    items={faqItems}
  >
    {#snippet copy()}
      {m.landing_partygames_why_copy()}
    {/snippet}
  </FaqSection>

  <CtaBand
    kicker={m.landing_partygames_cta_band_kicker()}
    title={m.landing_partygames_cta_band_title()}
    copy={m.landing_partygames_cta_band_copy()}
    artSrc="/images/props/invite-code-tile-cutout.png"
    artWebpSrc="/images/props/invite-code-tile-cutout.webp"
    artWidth="914"
    artHeight="680"
  >
    {#snippet actions()}
      <Button href={localeHref("/signup")} size="lg" rel="nofollow">
        {m.landing_partygames_cta_band_button()}
        <ArrowRight />
      </Button>
    {/snippet}
  </CtaBand>
</PublicStage>
