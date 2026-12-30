<script lang="ts">
  import { page } from "$app/state";
  import Seo from "$lib/components/seo.svelte";
  import { PublicStage } from "$lib/components/layout";
  import { AuthHero, EmailVerifiedPanel, emailVerifiedOf } from "$lib/modules/auth";
  import * as m from "$lib/paraglide/messages";

  const verified = $derived(emailVerifiedOf(page.url.searchParams));
</script>

<Seo
  title={m.auth_verified_seo_title()}
  description={m.auth_verified_body()}
  path="/login/verified"
  noindex
/>

<PublicStage variant="auth">
  <AuthHero
    kicker={m.auth_forgot_kicker()}
    title={verified ? m.auth_verified_title() : m.auth_verified_failed_title()}
    sceneSrc="/images/props/lobby-invite-stage.png"
  >
    {#snippet panel()}
      <EmailVerifiedPanel />
    {/snippet}
  </AuthHero>
</PublicStage>
