<script lang="ts">
  import { localeHref } from "$lib/core";
  import { page } from "$app/state";
  import Seo from "$lib/components/seo.svelte";
  import { PublicStage } from "$lib/components/layout";
  import {
    AuthHero,
    AuthHeroSwitch,
    SignupForm,
    authPageWithQuery,
    buildAuthPageHref,
    getAuthIntent,
    signedOAuthQuery,
  } from "$lib/modules/auth";
  import { LiveRoomChip } from "$lib/modules/landing";
  import * as m from "$lib/paraglide/messages";

  const redirectTo = $derived(page.url.searchParams.get("redirectTo"));
  const oauthQuery = $derived(signedOAuthQuery(page.url));
  const authIntent = $derived(getAuthIntent(redirectTo));
  const loginHref = $derived(
    oauthQuery ? authPageWithQuery("/login", oauthQuery) : buildAuthPageHref("/login", redirectTo),
  );
  const heroTitle = $derived(
    authIntent === "create-room"
      ? m.auth_signup_create_room_hero_title()
      : authIntent === "dashboard"
        ? m.auth_signup_dashboard_hero_title()
        : m.auth_signup_hero_title(),
  );
  const panelSubtitle = $derived(
    oauthQuery
      ? m.auth_signup_connect_subtitle()
      : authIntent === "create-room"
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
  <AuthHero
    kicker={m.auth_signup_kicker()}
    title={heroTitle}
    subtitle={panelSubtitle}
    sceneSrc="/images/props/host-pass-stage-cutout.png"
  >
    {#snippet panel()}
      <SignupForm {redirectTo} {oauthQuery} subtitle={panelSubtitle} />
    {/snippet}
    {#snippet sceneChip()}
      <LiveRoomChip status="open" code="HOSTPASS" playerCount={1} />
    {/snippet}
    {#snippet footer()}
      <AuthHeroSwitch>
        {m.auth_signup_switch_prompt()}
        <a href={localeHref(loginHref)}>{m.auth_signup_switch_cta()}</a>
      </AuthHeroSwitch>
    {/snippet}
  </AuthHero>
</PublicStage>
