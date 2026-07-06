<script lang="ts">
  import { page } from "$app/state";
  import { House } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { BrandLockup, PublicNav, PublicStage } from "$lib/components/layout";
  import {
    AuthHero,
    AuthHeroSwitch,
    SignupForm,
    buildAuthPageHref,
    getAuthIntent,
  } from "$lib/modules/auth";
  import { LiveRoomChip } from "$lib/modules/landing";
  import { Button } from "$lib/ui/components/button";
  import * as m from "$lib/paraglide/messages";

  const redirectTo = $derived(page.url.searchParams.get("redirectTo"));
  const authIntent = $derived(getAuthIntent(redirectTo));
  const loginHref = $derived(buildAuthPageHref("/login", redirectTo));
  const heroTitle = $derived(
    authIntent === "create-room"
      ? m.auth_signup_create_room_hero_title()
      : authIntent === "dashboard"
        ? m.auth_signup_dashboard_hero_title()
        : m.auth_signup_hero_title(),
  );
  const panelSubtitle = $derived(
    authIntent === "create-room"
      ? m.auth_signup_create_room_subtitle()
      : authIntent === "dashboard"
        ? m.auth_signup_dashboard_subtitle()
        : m.auth_signup_subtitle(),
  );
</script>

<Seo
  title={m.auth_signup_seo_title()}
  description={m.auth_signup_seo_description()}
  path="/signup"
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
    kicker="LIVE NOW"
    kickerVariant="cyan"
    title={heroTitle}
    subtitle={panelSubtitle}
    hideSubtitleOnMobile
    sceneSrc="/images/props/host-pass-stage-cutout.png"
  >
    {#snippet panel()}
      <SignupForm redirectTo={redirectTo} subtitle={panelSubtitle} />
    {/snippet}
    {#snippet sceneChip()}
      <LiveRoomChip status="open" code="HOSTPASS" playerCount={1} />
    {/snippet}
    {#snippet footer()}
      <AuthHeroSwitch>
        {m.auth_signup_switch_prompt()}
        <a href={loginHref}>{m.auth_signup_switch_cta()}</a>
      </AuthHeroSwitch>
    {/snippet}
  </AuthHero>
</PublicStage>
