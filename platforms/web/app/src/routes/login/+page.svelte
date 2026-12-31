<script lang="ts">
  import { localeHref } from "$lib/core";
  import { page } from "$app/state";
  import Seo from "$lib/components/seo.svelte";
  import { PublicStage } from "$lib/components/layout";
  import {
    AuthHero,
    AuthHeroSwitch,
    LoginForm,
    authPageWithQuery,
    buildAuthPageHref,
    getAuthIntent,
    isSessionEnded,
    signedOAuthQuery,
  } from "$lib/modules/auth";
  import { LiveRoomChip } from "$lib/modules/landing";
  import * as m from "$lib/paraglide/messages";

  const redirectTo = $derived(page.url.searchParams.get("redirectTo"));
  const oauthQuery = $derived(signedOAuthQuery(page.url));
  const authIntent = $derived(getAuthIntent(redirectTo));
  const signupHref = $derived(
    oauthQuery ? authPageWithQuery("/signup", oauthQuery) : buildAuthPageHref("/signup", redirectTo),
  );
  const heroTitle = $derived(
    authIntent === "create-room"
      ? m.auth_login_create_room_hero_title()
      : authIntent === "dashboard"
        ? m.auth_login_dashboard_hero_title()
        : m.auth_login_hero_title(),
  );
  const sessionEnded = $derived(isSessionEnded(page.url.searchParams));
  const panelSubtitle = $derived(
    sessionEnded
      ? m.auth_login_session_ended_subtitle()
      : oauthQuery
      ? m.auth_login_connect_subtitle()
      : authIntent === "create-room"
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
  <AuthHero
    kicker={m.auth_login_kicker()}
    title={heroTitle}
    subtitle={panelSubtitle}
    sceneSrc="/images/props/lobby-invite-stage.png"
  >
    {#snippet panel()}
      <LoginForm {redirectTo} {oauthQuery} subtitle={panelSubtitle} />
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
        <a href={localeHref(signupHref)}>{m.auth_login_switch_cta()}</a>
      </AuthHeroSwitch>
    {/snippet}
  </AuthHero>
</PublicStage>
