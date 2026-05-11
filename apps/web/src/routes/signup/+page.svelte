<script lang="ts">
  import { ArrowLeft } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { SignupForm } from "$lib/modules/auth";
  import { Button } from "$lib/ui/components/button";
  import * as m from "$lib/paraglide/messages";
</script>

<Seo
  title={m.auth_signup_seo_title()}
  description={m.auth_signup_seo_description()}
  path="/signup"
  noindex
/>

<main class="public-stage">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark brand-mark--square" aria-hidden="true"></span>
      <span>PartyRound</span>
    </a>
    <Button variant="ghost" size="sm" href="/">
      <ArrowLeft />
      {m.auth_nav_home()}
    </Button>
  </nav>

  <section class="auth-layout">
    <div class="auth-form-stack">
      <SignupForm />
    </div>

    <aside class="auth-art" aria-hidden="true">
      <img src="/images/props/host-pass-stage-cutout.png" alt="" />
    </aside>
  </section>
</main>
