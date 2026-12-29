<script lang="ts">
  import Seo from "$lib/components/seo.svelte";
  import { PublicStage } from "$lib/components/layout";
  import { AuthHero, ResetPasswordForm } from "$lib/modules/auth";
  import * as m from "$lib/paraglide/messages";
</script>

<Seo
  title={m.auth_reset_seo_title()}
  description={m.auth_reset_subtitle()}
  path="/login/reset"
  noindex
/>

<PublicStage variant="auth">
  <AuthHero
    kicker={m.auth_forgot_kicker()}
    title={m.auth_reset_title()}
    subtitle={m.auth_reset_subtitle()}
    sceneSrc="/images/props/lobby-invite-stage.png"
  >
    {#snippet panel()}
      <ResetPasswordForm />
    {/snippet}
  </AuthHero>
</PublicStage>
