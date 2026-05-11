<script lang="ts">
  import { page } from "$app/state";
  import { ArrowRight, LayoutDashboard, Sparkles } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { Button } from "$lib/ui/components/button";

  const title = "Free Online Party Games: Who Am I & Quiz | PartyRound";
  const description =
    "Play free online party games with friends. Create a room, share a code, and host Who Am I or quiz rounds in any browser with no download.";

  const gamePages = [
    {
      name: "Who Am I game online",
      path: "/who-am-i-game-online",
      description:
        "Play the classic Who Am I guessing game online with private room codes and browser-based turns.",
    },
    {
      name: "Quiz game with friends online",
      path: "/quiz-game-with-friends",
      description:
        "Host a live online quiz game with friends, generated questions, room codes, and group scoring.",
    },
  ] as const;

  const homeSchema = $derived([
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "PartyRound",
      description,
      url: page.url.origin,
      inLanguage: "en",
      publisher: {
        "@type": "Organization",
        name: "PartyRound",
        url: page.url.origin,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "PartyRound",
      description,
      applicationCategory: "GameApplication",
      applicationSubCategory: "Online party games",
      operatingSystem: "Any web browser",
      url: page.url.origin,
      image: new URL("/images/props/game-props-collage.png", page.url.origin).toString(),
      browserRequirements: "Requires a modern web browser",
      isAccessibleForFree: true,
      featureList: [
        "Room codes for joining online party games",
        "Who Am I guessing rounds",
        "Live quiz games with friends",
        "Browser play with no download",
      ],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Online party games on PartyRound",
      itemListElement: gamePages.map((game, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: game.name,
        description: game.description,
        url: new URL(game.path, page.url.origin).toString(),
      })),
    },
  ]);
</script>

<Seo {title} {description} path="/" jsonLd={homeSchema} />

<main class="public-stage public-stage--landing pb-16">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark brand-mark--square" aria-hidden="true"></span>
      <span>PartyRound</span>
    </a>
    <div class="flex items-center gap-2">
      <Button variant="ghost" size="sm" href="/login" rel="nofollow">Sign in</Button>
      <Button variant="ghost" size="sm" href="/app/dashboard" rel="nofollow" aria-label="Rooms">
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
          <Button
            href="/join/DEMO42"
            size="lg"
            rel="nofollow"
            class="landing-primary-button w-full sm:w-auto"
          >
            <span>Enter room</span>
            <span class="landing-button-code">DEMO42</span>
            <ArrowRight />
          </Button>
          <Button
            href="/login"
            size="lg"
            variant="outline"
            rel="nofollow"
            class="landing-secondary-button w-full sm:w-auto"
          >
            <Sparkles />
            Create lobby
          </Button>
        </div>
        <a
          href="/online-party-games"
          class="text-sm font-semibold text-neutral-700 underline-offset-4 hover:text-neutral-950 hover:underline"
        >
          Explore online party games with friends
        </a>
      </div>
    </div>

    <div class="landing-hero-art" aria-hidden="true">
      <img class="landing-hero-art__img" src="/images/props/game-room-hero.png" alt="" />
      <div class="landing-room-card landing-room-card--chip">
        <div class="landing-room-card__meta">
          <span><i></i> Open</span>
          <span>Round 01</span>
        </div>
        <strong>DEMO42</strong>
        <div class="landing-room-card__players landing-room-card__players--dots">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <em>4 joined</em>
        </div>
      </div>
    </div>
  </section>

  <section class="landing-how">
    <div class="landing-how__head">
      <div class="space-y-4">
        <span class="public-kicker public-kicker--cyan">How it plays</span>
        <h2>One lobby. Two modes. Zero dead air.</h2>
      </div>
      <p>
        Open a room, gather people, play. The host runs the round from a
        laptop; everyone else joins from phones, tablets, or laptops.
      </p>
    </div>

    <div class="landing-how__grid">
      <article class="landing-how__card">
        <span class="landing-how__num">01</span>
        <h3>Open the room</h3>
        <p>
          Pick a mode, name the table, and a six-letter code drops on screen.
          Share it in the chat, the call, or the couch.
        </p>
      </article>
      <article class="landing-how__card">
        <span class="landing-how__num">02</span>
        <h3>Gather the seats</h3>
        <p>
          Players type the code, pick a name, and land in the lobby. Hosts
          see who is ready and who is still tying their shoes.
        </p>
      </article>
      <article class="landing-how__card">
        <span class="landing-how__num">03</span>
        <h3>Run the round</h3>
        <p>
          Reveal prompts, count down, and watch the scoreboard tilt. Reopen
          the lobby for a rematch in one click.
        </p>
      </article>
    </div>
  </section>

  <section class="landing-modes">
    <div class="landing-how__head">
      <span class="public-kicker public-kicker--yellow">What is open</span>
    </div>
    <div class="landing-modes__grid">
      <a href="/who-am-i-game-online" class="landing-mode">
        <div class="landing-mode__img">
          <img src="/images/props/who-am-i-stage-cutout.png" alt="" aria-hidden="true" />
        </div>
        <div class="landing-mode__row">
          <h3>Who Am I</h3>
          <span class="landing-mode__pill">live</span>
        </div>
        <p class="landing-mode__body">
          Everyone gets a secret role. Ask yes/no questions, guess your own.
          The room is the answer.
        </p>
        <div class="landing-mode__meta">
          <span>3–10 players</span><span>·</span><span>~12 min/round</span>
        </div>
      </a>
      <a href="/quiz-game-with-friends" class="landing-mode">
        <div class="landing-mode__img">
          <img src="/images/props/question-card-stack.png" alt="" aria-hidden="true" />
        </div>
        <div class="landing-mode__row">
          <h3>Quiz rounds</h3>
          <span class="landing-mode__pill">live</span>
        </div>
        <p class="landing-mode__body">
          Bring your own questions or pick a deck. Buzzers, scoring, and a
          podium reveal at the end.
        </p>
        <div class="landing-mode__meta">
          <span>3–12 players</span><span>·</span><span>~15 min/round</span>
        </div>
      </a>
    </div>
  </section>

  <section class="landing-cta">
    <div class="landing-cta__card">
      <div class="landing-cta__copy">
        <span class="landing-cta__kicker">Ready when the group is</span>
        <h2>Open a room. Share the code. Start a quick round from the browser.</h2>
        <div class="landing-cta__actions">
          <Button
            href="/login"
            size="lg"
            variant="secondary"
            rel="nofollow"
            class="border-transparent !bg-white text-neutral-950 shadow-none hover:!bg-white/90"
          >
            Open a room
          </Button>
          <Button
            href="/login"
            size="lg"
            variant="ghost"
            rel="nofollow"
            class="!text-white/85 hover:!bg-white/10 hover:!text-white"
          >
            Sign in
            <ArrowRight />
          </Button>
        </div>
      </div>
      <div class="landing-cta__art" aria-hidden="true">
        <img src="/images/props/invite-code-tile.png" alt="" />
      </div>
    </div>
  </section>
</main>
