<script lang="ts">
  import { page } from "$app/state";
  import {
    ArrowRight,
    Gamepad2,
    LayoutDashboard,
    Link,
    Sparkles,
    Trophy,
    Users,
  } from "@lucide/svelte";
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

  const faqItems = [
    {
      question: "What can we play on PartyRound?",
      answer:
        "PartyRound currently supports Who Am I guessing rooms and live quiz rooms, both built around the same quick room-code flow.",
    },
    {
      question: "Do players need accounts?",
      answer:
        "Players can join with a room code from their browser. Host accounts are used to create and manage rooms.",
    },
    {
      question: "Can we use it for remote game night?",
      answer:
        "Yes. A host creates a room, shares the code over chat or a call, and everyone joins from a phone, tablet, or laptop.",
    },
    {
      question: "Is PartyRound free to try?",
      answer:
        "Yes. You can try the browser game flow with a demo room, and the public game pages are built around free online party game formats.",
    },
    {
      question: "Which online party game should we start with?",
      answer:
        "Start with Who Am I for a social guessing round, or choose a quiz game when you want questions, answers, and scoring.",
    },
  ];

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
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqItems.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ]);
</script>

<Seo {title} {description} path="/" jsonLd={homeSchema} />

<main class="public-stage public-stage--landing px-4 pb-16">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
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
          <Button href="/join/DEMO42" size="lg" rel="nofollow" class="landing-primary-button w-full sm:w-auto">
            <span>Enter room</span>
            <span class="landing-button-code">DEMO42</span>
            <ArrowRight />
          </Button>
          <Button href="/login" size="lg" variant="outline" rel="nofollow" class="landing-secondary-button w-full sm:w-auto">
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
      <img class="collage-room collage-room--home" src="/images/props/game-room-hero.png" alt="" />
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

  <section class="landing-inside relative z-10 mx-auto w-full max-w-6xl py-8">
    <div class="landing-inside__intro">
      <div class="space-y-4">
        <span class="public-kicker">What is inside</span>
        <h2>One lobby. Two game modes. Zero dead air.</h2>
      </div>
      <p>
        PartyRound keeps the whole night in one shared room: a short code,
        live players, and rounds that feel ready before the group starts
        drifting into the chat.
      </p>
    </div>

    <div class="landing-system">
      <article class="landing-console" aria-label="PartyRound lobby preview">
        <div class="landing-console__top">
          <span class="landing-console__live"><i></i> Lobby live</span>
          <span>4 joined</span>
        </div>

        <div class="landing-console__main">
          <p>Room code</p>
          <strong>DEMO42</strong>
          <span>Ready for the group chat, the call, or the couch.</span>
        </div>

        <div class="landing-console__flow">
          <span><Link /> Share</span>
          <span><Users /> Gather</span>
          <span><Gamepad2 /> Play</span>
        </div>

        <div class="landing-console__meta">
          <div>
            <span>Join path</span>
            <strong>No app</strong>
          </div>
          <div>
            <span>Host view</span>
            <strong>One room</strong>
          </div>
          <div>
            <span>Round state</span>
            <strong>Live sync</strong>
          </div>
        </div>
      </article>

      <div class="landing-game-choices">
        <a href="/who-am-i-game-online" class="landing-game-choice landing-game-choice--who">
          <div class="landing-game-choice__copy">
            <span class="landing-game-choice__kicker"><Users /> Mystery identity</span>
            <h3>Who Am I</h3>
            <p>Hidden roles, yes-or-no questions, and a clean handoff to the next reveal.</p>
          </div>
          <img src="/images/props/mystery-role-token.png" alt="" aria-hidden="true" />
          <span class="landing-game-choice__cta">
            Explore
            <ArrowRight />
          </span>
        </a>

        <a href="/quiz-game-with-friends" class="landing-game-choice landing-game-choice--quiz">
          <div class="landing-game-choice__copy">
            <span class="landing-game-choice__kicker"><Trophy /> Live trivia</span>
            <h3>Quiz rooms</h3>
            <p>Generated questions, team or solo answers, and scoring everyone can follow.</p>
          </div>
          <img src="/images/props/question-card-stack.png" alt="" aria-hidden="true" />
          <span class="landing-game-choice__cta">
            Explore
            <ArrowRight />
          </span>
        </a>
      </div>
    </div>
  </section>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl gap-5 py-10 lg:grid-cols-[1fr_0.86fr]">
    <div class="rounded-lg border border-neutral-950/10 bg-white/70 p-6 shadow-[0_18px_44px_rgba(16,16,20,0.08)] backdrop-blur">
      <span class="public-kicker">Browser game night</span>
      <h2 class="mt-4 font-clash text-4xl font-semibold leading-tight text-neutral-950">
        Play free online party games with friends in any browser.
      </h2>
      <p class="mt-4 text-base leading-7 text-neutral-600">
        PartyRound is made for groups searching for free online party games,
        a <a href="/who-am-i-game-online" class="font-semibold text-neutral-950 underline-offset-4 hover:underline">Who Am I game online</a>,
        or a <a href="/quiz-game-with-friends" class="font-semibold text-neutral-950 underline-offset-4 hover:underline">quiz game with friends</a>
        that starts quickly. The host creates one room, shares a short code, and
        players join from phones, tablets, or laptops.
      </p>
      <p class="mt-4 text-base leading-7 text-neutral-600">
        Use it for virtual game night, in-person parties, classroom review,
        family calls, and team icebreakers where a lightweight browser game is
        easier than installing another app.
      </p>
    </div>

    <aside class="rounded-lg border border-neutral-950/10 bg-white/70 p-6 shadow-[0_18px_44px_rgba(16,16,20,0.08)] backdrop-blur">
      <h2 class="font-clash text-3xl font-semibold leading-tight text-neutral-950">
        Popular ways to play
      </h2>
      <div class="mt-5 grid gap-4">
        <a href="/online-party-games" class="group block border-t border-neutral-950/10 pt-4">
          <span class="text-xs font-bold uppercase leading-none text-neutral-500">Game hub</span>
          <span class="mt-2 flex items-center justify-between gap-3 font-clash text-2xl font-semibold leading-tight text-neutral-950">
            Online party games with friends
            <ArrowRight class="size-4 transition-transform group-hover:translate-x-1" />
          </span>
        </a>
        <a href="/who-am-i-game-online" class="group block border-t border-neutral-950/10 pt-4">
          <span class="text-xs font-bold uppercase leading-none text-neutral-500">Guessing game</span>
          <span class="mt-2 flex items-center justify-between gap-3 font-clash text-2xl font-semibold leading-tight text-neutral-950">
            Who Am I game online
            <ArrowRight class="size-4 transition-transform group-hover:translate-x-1" />
          </span>
        </a>
        <a href="/quiz-game-with-friends" class="group block border-t border-neutral-950/10 pt-4">
          <span class="text-xs font-bold uppercase leading-none text-neutral-500">Trivia room</span>
          <span class="mt-2 flex items-center justify-between gap-3 font-clash text-2xl font-semibold leading-tight text-neutral-950">
            Quiz game with friends
            <ArrowRight class="size-4 transition-transform group-hover:translate-x-1" />
          </span>
        </a>
      </div>
    </aside>
  </section>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl gap-4 py-10 md:grid-cols-3">
    <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_18px_44px_rgba(16,16,20,0.08)] backdrop-blur">
      <Link class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">Share the room</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        Start from one browser tab, copy the room code, and drop it into the
        group chat or video call.
      </p>
    </article>
    <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_18px_44px_rgba(16,16,20,0.08)] backdrop-blur">
      <Gamepad2 class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">Pick the round</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        Choose a guessing game or quiz flow, then let the host guide the room
        through setup and play.
      </p>
    </article>
    <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_18px_44px_rgba(16,16,20,0.08)] backdrop-blur">
      <Sparkles class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">Keep it moving</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        Players see the same room state, so questions, answers, turns, and
        scores stay in sync.
      </p>
    </article>
  </section>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl gap-8 py-10 lg:grid-cols-[0.82fr_1fr]">
    <div class="space-y-4">
      <span class="public-kicker">Made for</span>
      <h2 class="font-clash text-4xl font-semibold leading-tight text-neutral-950">
        Casual groups, quick hosts, and zero setup ceremony.
      </h2>
      <p class="text-base leading-7 text-neutral-600">
        Use PartyRound for remote hangouts, house parties, classroom warmups,
        team icebreakers, or family game night. It is deliberately light: open a
        room, gather people, play.
      </p>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_14px_34px_rgba(16,16,20,0.06)] backdrop-blur">
        <p class="text-xs font-bold uppercase leading-none text-neutral-500">Remote friends</p>
        <h3 class="mt-3 font-clash text-2xl font-semibold leading-tight text-neutral-950">Play over a call</h3>
        <p class="mt-3 text-sm leading-6 text-neutral-600">
          Keep the conversation in your video app and let PartyRound handle the room.
        </p>
      </article>
      <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_14px_34px_rgba(16,16,20,0.06)] backdrop-blur">
        <p class="text-xs font-bold uppercase leading-none text-neutral-500">In-person parties</p>
        <h3 class="mt-3 font-clash text-2xl font-semibold leading-tight text-neutral-950">Phones become controllers</h3>
        <p class="mt-3 text-sm leading-6 text-neutral-600">
          Everyone can join from the device already in their hand.
        </p>
      </article>
      <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_14px_34px_rgba(16,16,20,0.06)] backdrop-blur">
        <p class="text-xs font-bold uppercase leading-none text-neutral-500">Team sessions</p>
        <h3 class="mt-3 font-clash text-2xl font-semibold leading-tight text-neutral-950">Warm up the room</h3>
        <p class="mt-3 text-sm leading-6 text-neutral-600">
          Run a low-friction quiz or guessing round before the agenda starts.
        </p>
      </article>
      <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_14px_34px_rgba(16,16,20,0.06)] backdrop-blur">
        <p class="text-xs font-bold uppercase leading-none text-neutral-500">Classes</p>
        <h3 class="mt-3 font-clash text-2xl font-semibold leading-tight text-neutral-950">Make review playful</h3>
        <p class="mt-3 text-sm leading-6 text-neutral-600">
          Turn a topic into a browser quiz without asking students to install an app.
        </p>
      </article>
    </div>
  </section>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl gap-8 py-10 lg:grid-cols-[0.72fr_1fr]">
    <div class="space-y-4">
      <span class="public-kicker">Questions</span>
      <h2 class="font-clash text-4xl font-semibold leading-tight text-neutral-950">
        Tiny setup, clear rules, room-code friendly.
      </h2>
      <p class="text-base leading-7 text-neutral-600">
        Looking for the full game list? Visit the
        <a href="/online-party-games" class="font-semibold text-neutral-950 underline-offset-4 hover:underline">online party games</a>
        hub.
      </p>
    </div>

    <div class="grid gap-3">
      {#each faqItems as item}
        <details class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_14px_34px_rgba(16,16,20,0.06)] backdrop-blur">
          <summary class="cursor-pointer font-clash text-xl font-semibold text-neutral-950">
            {item.question}
          </summary>
          <p class="mt-3 text-sm leading-6 text-neutral-600">{item.answer}</p>
        </details>
      {/each}
    </div>
  </section>

  <section class="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-5 rounded-lg border border-neutral-950/10 bg-neutral-950 p-6 text-white shadow-[0_24px_70px_rgba(16,16,20,0.18)] sm:flex-row sm:items-center">
    <div>
      <Sparkles class="mb-3 size-5 text-[#f5d75c]" />
      <h2 class="font-clash text-3xl font-semibold leading-tight">Ready when the group is.</h2>
      <p class="mt-2 max-w-2xl text-sm leading-6 text-white/70">
        Create a room, share the code, and start a quick round from the browser.
      </p>
    </div>
    <Button href="/login" size="lg" variant="secondary" rel="nofollow" class="w-full sm:w-auto">
      Create lobby
      <ArrowRight />
    </Button>
  </section>
</main>
