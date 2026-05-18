<script lang="ts">
  import { ArrowLeft } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { BrandLockup, PublicNav, PublicStage } from "$lib/components/layout";
  import { AuthHero, AuthHeroSwitch, LoginForm } from "$lib/modules/auth";
  import { LiveRoomChip } from "$lib/modules/landing";
  import { Button } from "$lib/ui/components/button";
  import * as m from "$lib/paraglide/messages";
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
    <Button variant="ghost" size="sm" href="/">
      <ArrowLeft />
      {m.auth_nav_home()}
    </Button>
  </PublicNav>

  <AuthHero
    kicker="LIVE NOW"
    kickerVariant="cyan"
    title="Enter the lobby."
    subtitle={m.auth_login_subtitle()}
    sceneSrc="/images/props/lobby-invite-stage.png"
  >
    {#snippet panel()}
      <LoginForm />
    {/snippet}
    {#snippet sceneChip()}
      <LiveRoomChip status="live" round="ROUND 02" code="DEMO42" playerCount={4} />
    {/snippet}
    {#snippet footer()}
      <AuthHeroSwitch>
        New to PartyRound?
        <a href="/signup">Claim a host pass</a>
      </AuthHeroSwitch>
    {/snippet}
  </AuthHero>
</PublicStage>
