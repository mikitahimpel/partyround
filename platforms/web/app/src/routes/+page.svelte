<script lang="ts">
  import { localeHref } from "$lib/core";
  import { page } from "$app/state";
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import Seo from "$lib/components/seo.svelte";
  import { PublicStage } from "$lib/components/layout";
  import { JoinRoomTrigger } from "$lib/modules/command-palette";
  import {
    ClaudeSection,
    CtaBand,
    gameListSchema,
    HowItPlaysSection,
    LiveRoomChip,
    MadeForSection,
    landingGames,
    ModesSection,
    PageHero,
    ProofStrip,
    SceneCard,
    softwareApplicationSchema,
    webSiteSchema,
  } from "$lib/modules/landing";
  import { Button } from "@partyround/ui/button";
  import { boardName } from "$lib/modules/game/board/name";
  import * as m from "$lib/paraglide/messages";

  const title = $derived(m.landing_home_seo_title());
  const description = $derived(m.landing_home_seo_description());

  const gamePages = $derived(landingGames().map((game) => game.listing));

  const homeSchema = $derived([
    webSiteSchema(page.url.origin, description),
    softwareApplicationSchema(page.url.origin, {
      description,
      subcategory: m.landing_home_schema_app_subcategory(),
      operatingSystem: m.landing_home_schema_operating_system(),
      browserRequirements: m.landing_home_schema_browser_requirements(),
      image: "/images/props/game-props-collage.png",
      features: [
        m.landing_home_schema_feature_1(),
        m.landing_home_schema_feature_2(),
        m.landing_home_schema_feature_3(),
        m.landing_home_schema_feature_4(),
        m.landing_home_schema_feature_5(),
      ],
    }),
    gameListSchema(page.url.origin, m.landing_home_schema_itemlist_name(), gamePages),
  ]);

  const proofPoints = $derived([
    {
      value: m.landing_home_proof_1_value(),
      label: m.landing_home_proof_1_label(),
      image: "/images/props/lobby-invite-stage.png",
      webpImage: "/images/props/lobby-invite-stage.webp",
    },
    {
      value: m.landing_home_proof_2_value(),
      label: m.landing_home_proof_2_label({ name: boardName() }),
      image: "/images/props/game-props-collage.png",
      webpImage: "/images/props/game-props-collage.webp",
    },
    {
      value: m.landing_home_proof_3_value(),
      label: m.landing_home_proof_3_label(),
      image: "/images/props/mystery-role-token.png",
      webpImage: "/images/props/mystery-role-token.webp",
    },
  ]);

  const steps = $derived([
    {
      title: m.landing_home_how_step_1_title(),
      copy: m.landing_home_how_step_1_copy(),
      image: "/images/props/landing-how-open-room.png",
      webpImage: "/images/props/landing-how-open-room.webp",
    },
    {
      title: m.landing_home_how_step_2_title(),
      copy: m.landing_home_how_step_2_copy(),
      image: "/images/props/landing-how-gather-seats.png",
      webpImage: "/images/props/landing-how-gather-seats.webp",
    },
    {
      title: m.landing_home_how_step_3_title(),
      copy: m.landing_home_how_step_3_copy(),
      image: "/images/props/landing-how-run-round.png",
      webpImage: "/images/props/landing-how-run-round.webp",
    },
  ]);
</script>

<Seo {title} {description} path="/" jsonLd={homeSchema} />

<PublicStage variant="landing">
  <PageHero
    kicker={m.landing_home_hero_kicker()}
    title={m.landing_home_hero_title({ name: boardName() })}
    copy={m.landing_home_hero_subtitle()}
  >
    {#snippet actions()}
      <Button href={localeHref("/signup")} size="lg" rel="nofollow">
        {m.landing_home_cta_create_lobby()}
        <ArrowRight />
      </Button>
      <Button href={localeHref("/online-party-games")} size="lg" variant="outline">
        {m.landing_home_explore_link()}
      </Button>
    {/snippet}
    {#snippet footnote()}
      {m.landing_join_code_prompt()}
      <JoinRoomTrigger>{m.landing_join_code_cta()}</JoinRoomTrigger>
    {/snippet}
    {#snippet scene()}
      <SceneCard
        src="/images/props/game-room-hero.png"
        webpSrc="/images/props/game-room-hero.webp"
        loading="eager"
        fetchpriority="high"
      >
        <LiveRoomChip
          status="open"
          statusLabel={m.landing_room_preview_status()}
          round={m.landing_room_preview_round()}
          code="DEMO42"
          playerCount={4}
          joinedLabel={m.landing_room_preview_players({ count: 4 })}
        />
      </SceneCard>
    {/snippet}
  </PageHero>

  <ProofStrip label={m.landing_home_proof_label()} points={proofPoints} />

  <HowItPlaysSection
    kicker={m.landing_home_how_kicker()}
    title={m.landing_home_how_title()}
    {steps}
  />

  <MadeForSection />

  <ModesSection />

  <ClaudeSection />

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
