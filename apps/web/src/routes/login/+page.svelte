<script lang="ts">
  import { ArrowLeft } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { LoginForm } from "$lib/modules/auth";
  import { Button } from "$lib/ui/components/button";
</script>

<Seo
  title="Host Sign In | PartyRound"
  description="Sign in to reopen saved rooms, prompts, and player seats for PartyRound."
  path="/login"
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
      Home
    </Button>
  </nav>

  <section class="auth-layout">
    <div class="auth-form-stack">
      <LoginForm />
    </div>

    <aside class="auth-art" aria-hidden="true">
      <img src="/images/props/host-pass-stage-cutout.png" alt="" />
    </aside>
  </section>
</main>
