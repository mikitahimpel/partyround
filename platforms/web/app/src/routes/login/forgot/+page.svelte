<script lang="ts">
  import Seo from "$lib/components/seo.svelte";
  import { PublicStage } from "$lib/components/layout";
  import {
    AuthHero,
    AuthHeroSwitch,
    ForgotPasswordForm,
    localizedAuthHref,
  } from "$lib/modules/auth";
  import * as m from "$lib/paraglide/messages";
</script>

<Seo
  title={m.auth_forgot_seo_title()}
  description={m.auth_forgot_subtitle()}
  path="/login/forgot"
  noindex
/>

<PublicStage variant="auth">
  <AuthHero
    kicker={m.auth_forgot_kicker()}
    title={m.auth_forgot_hero_title()}
    subtitle={m.auth_forgot_subtitle()}
    sceneSrc="/images/props/lobby-invite-stage.png"
  >
    {#snippet panel()}
      <ForgotPasswordForm />
    {/snippet}
    {#snippet footer()}
      <AuthHeroSwitch><a href={localizedAuthHref("/login")}>{m.auth_forgot_back()}</a></AuthHeroSwitch>
    {/snippet}
  </AuthHero>
</PublicStage>
