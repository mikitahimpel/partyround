<script lang="ts">
  import { ArrowLeft } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { BrandLockup, PublicNav, PublicStage } from "$lib/components/layout";
  import { AuthHero, AuthHeroSwitch, SignupForm } from "$lib/modules/auth";
  import { LiveRoomChip } from "$lib/modules/landing";
  import { Button } from "$lib/ui/components/button";
  import * as m from "$lib/paraglide/messages";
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
    <Button variant="ghost" size="sm" href="/">
      <ArrowLeft />
      {m.auth_nav_home()}
    </Button>
  </PublicNav>

  <AuthHero
    kicker="LIVE NOW"
    kickerVariant="cyan"
    title="Claim a host pass."
    subtitle={m.auth_signup_subtitle()}
    hideSubtitleOnMobile
    sceneSrc="/images/props/host-pass-stage-cutout.png"
  >
    {#snippet panel()}
      <SignupForm />
    {/snippet}
    {#snippet sceneChip()}
      <LiveRoomChip status="open" code="HOSTPASS" playerCount={1} />
    {/snippet}
    {#snippet footer()}
      <AuthHeroSwitch>
        Already a host?
        <a href="/login">Enter the lobby</a>
      </AuthHeroSwitch>
    {/snippet}
  </AuthHero>
</PublicStage>
