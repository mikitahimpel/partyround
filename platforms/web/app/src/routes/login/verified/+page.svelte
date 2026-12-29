<script lang="ts">
  import Seo from "$lib/components/seo.svelte";
  import { PublicStage } from "$lib/components/layout";
  import { AuthHero, EmailVerifiedPanel } from "$lib/modules/auth";
  import * as m from "$lib/paraglide/messages";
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
    title={m.auth_verified_title()}
    sceneSrc="/images/props/lobby-invite-stage.png"
  >
    {#snippet panel()}
      <EmailVerifiedPanel />
    {/snippet}
  </AuthHero>
</PublicStage>
