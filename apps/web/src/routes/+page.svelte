<script lang="ts">
  import { page } from "$app/state";
  import { ArrowRight, LayoutDashboard, Sparkles } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { Button } from "$lib/ui/components/button";

  const title = "Free Online Party Games With Friends | Party Games";
  const description =
    "Create a room, share a code, and play Who Am I and quiz games with friends in your browser. No download, fast setup, built for game night.";

  const homeSchema = $derived([
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Party Games",
      url: page.url.origin,
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "Party Games",
      applicationCategory: "GameApplication",
      operatingSystem: "Any web browser",
      url: page.url.origin,
      image: new URL("/images/props/game-props-collage.png", page.url.origin).toString(),
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
  ]);
</script>

<Seo {title} {description} path="/" jsonLd={homeSchema} />

<main class="public-stage public-stage--landing px-4 pb-6">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>Party Games</span>
    </a>
    <div class="flex items-center gap-2">
      <Button variant="ghost" size="sm" href="/login">Sign in</Button>
      <Button variant="ghost" size="sm" href="/app/dashboard" aria-label="Rooms">
        <LayoutDashboard />
        <span class="hidden sm:inline">Rooms</span>
      </Button>
    </div>
  </nav>

  <section class="landing-hero">
    <div class="flex flex-col items-start gap-7">
      <span class="public-kicker">Lobby live</span>
      <div class="space-y-5">
        <h1 class="display-title">Free online party games.</h1>
        <p class="display-copy">
          Create a room, share a code, and play Who Am I or quiz rounds with
          friends in your browser.
        </p>
      </div>

      <div class="landing-actions">
        <div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button href="/join/DEMO42" size="lg" class="landing-primary-button w-full sm:w-auto">
            <span>Enter room</span>
            <span class="landing-button-code">DEMO42</span>
            <ArrowRight />
          </Button>
          <Button href="/login" size="lg" variant="outline" class="landing-secondary-button w-full sm:w-auto">
            <Sparkles />
            Create lobby
          </Button>
        </div>
        <a href="/online-party-games" class="text-sm font-semibold text-neutral-700 underline-offset-4 hover:text-neutral-950 hover:underline">
          Explore online party games with friends
        </a>
      </div>
    </div>

    <div class="collage-board" aria-hidden="true">
      <div class="collage-halo"></div>
      <img class="collage-room" src="/images/props/game-room-hero.png" alt="" />
      <div class="landing-room-card">
        <div class="landing-room-card__meta">
          <span><i></i> Open</span>
          <span>Round 01</span>
        </div>
        <strong>DEMO42</strong>
        <div class="landing-room-card__players">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <em>4 joined</em>
        </div>
      </div>
    </div>
  </section>
</main>
