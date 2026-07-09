<script lang="ts">
  import { page } from "$app/state";
  import { House } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { BrandLockup, PublicNav, PublicStage } from "$lib/components/layout";
  import {
    AuthHero,
    AuthHeroSwitch,
    LoginForm,
    buildAuthPageHref,
    getAuthIntent,
  } from "$lib/modules/auth";
  import { LiveRoomChip } from "$lib/modules/landing";
  import { Button } from "$lib/ui/components/button";
  import * as m from "$lib/paraglide/messages";

  const redirectTo = $derived(page.url.searchParams.get("redirectTo"));
  const authIntent = $derived(getAuthIntent(redirectTo));
  const signupHref = $derived(buildAuthPageHref("/signup", redirectTo));
  const heroTitle = $derived(
    authIntent === "create-room"
      ? m.auth_login_create_room_hero_title()
      : authIntent === "dashboard"
        ? m.auth_login_dashboard_hero_title()
        : m.auth_login_hero_title(),
  );
  const panelSubtitle = $derived(
    authIntent === "create-room"
      ? m.auth_login_create_room_subtitle()
      : authIntent === "dashboard"
        ? m.auth_login_dashboard_subtitle()
        : m.auth_login_subtitle(),
  );
</script>

<Seo
  title={m.auth_login_seo_title()}
  description={m.auth_login_seo_description()}
  path="/login"
  noindex
/>

<PublicStage variant="auth">
  <PublicNav>
    <BrandLockup />
    <Button variant="outline" size="sm" href="/">
      <House />
      {m.auth_nav_home()}
    </Button>
  </PublicNav>

  <AuthHero
    kicker={m.auth_login_kicker()}
    kickerVariant="cyan"
    title={heroTitle}
    subtitle={panelSubtitle}
    sceneSrc="/images/props/lobby-invite-stage.png"
  >
    {#snippet panel()}
      <LoginForm redirectTo={redirectTo} subtitle={panelSubtitle} />
    {/snippet}
    {#snippet sceneChip()}
      <LiveRoomChip
        status="live"
        statusLabel={m.landing_room_preview_status()}
        round={m.landing_room_preview_round()}
        code="DEMO42"
        playerCount={4}
        joinedLabel={m.landing_room_preview_players({ count: 4 })}
      />
    {/snippet}
    {#snippet footer()}
      <AuthHeroSwitch>
        {m.auth_login_switch_prompt()}
        <a href={signupHref}>{m.auth_login_switch_cta()}</a>
      </AuthHeroSwitch>
    {/snippet}
  </AuthHero>
</PublicStage>
