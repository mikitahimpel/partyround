<script lang="ts">
  import { page } from "$app/state";
  import { ArrowRight, Gamepad2, Link, Sparkles, Users } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { Button } from "$lib/ui/components/button";

  const title = "Free Online Party Games With Friends | Party Games";
  const description =
    "Create a room, share a code, and play online party games with friends in your browser. Start Who Am I and quiz rounds with no download.";

  const faqItems = [
    {
      question: "Can we play without downloading an app?",
      answer:
        "Yes. Players join from a browser with a room code, so the host can start a round without asking everyone to install anything.",
    },
    {
      question: "What games are available?",
      answer:
        "The app currently supports Who Am I style guessing rounds and quiz rooms, with more party game formats designed around the same shared lobby flow.",
    },
    {
      question: "Is it good for remote game night?",
      answer:
        "Yes. The room code flow works for remote groups, house parties, classrooms, and team icebreakers where everyone already has a phone nearby.",
    },
  ];

  const pageSchema = $derived([
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "Free Online Party Games With Friends",
      description,
      url: new URL("/online-party-games", page.url.origin).toString(),
      isPartOf: {
        "@type": "WebSite",
        name: "Party Games",
        url: page.url.origin,
      },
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

<Seo {title} {description} path="/online-party-games" jsonLd={pageSchema} />

<main class="public-stage public-stage--landing px-4 pb-16">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>Party Games</span>
    </a>
    <div class="flex items-center gap-2">
      <Button variant="ghost" size="sm" href="/login">Sign in</Button>
      <Button variant="ghost" size="sm" href="/join/DEMO42">Join demo</Button>
    </div>
  </nav>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-10 py-10 lg:grid-cols-[1fr_0.82fr] lg:py-16">
    <div class="flex flex-col items-start gap-7">
      <span class="public-kicker">Online party games</span>
      <div class="space-y-5">
        <h1 class="display-title max-w-[10ch]">Free online party games with friends</h1>
        <p class="display-copy">
          Start a browser room, share the code, and play quick rounds of Who Am I
          and quiz games with friends. No download, no setup ceremony.
        </p>
      </div>

      <div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button href="/login" size="lg" class="w-full sm:w-auto">
          Create a room
          <ArrowRight />
        </Button>
        <Button href="/join/DEMO42" size="lg" variant="outline" class="w-full sm:w-auto">
          Try demo room
        </Button>
      </div>
    </div>

    <div class="collage-board min-h-[24rem]" aria-hidden="true">
      <div class="collage-halo"></div>
      <img class="collage-room" src="/images/props/game-room-hero.png" alt="" />
      <div class="landing-room-card">
        <div class="landing-room-card__meta">
          <span><i></i> Browser room</span>
          <span>Live</span>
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

  <section class="relative z-10 mx-auto grid w-full max-w-6xl gap-4 py-8 md:grid-cols-3">
    <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_18px_44px_rgba(16,16,20,0.08)] backdrop-blur">
      <Link class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">Share one link</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        Send a room code to the group and let everyone join from the device they
        already have open.
      </p>
    </article>
    <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_18px_44px_rgba(16,16,20,0.08)] backdrop-blur">
      <Gamepad2 class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">Pick a quick game</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        Run a <a href="/who-am-i-game-online" class="font-semibold text-neutral-950 underline-offset-4 hover:underline">Who Am I guessing round</a>,
        switch into a <a href="/quiz-game-with-friends" class="font-semibold text-neutral-950 underline-offset-4 hover:underline">quiz game</a>,
        and keep game night moving without changing tools.
      </p>
    </article>
    <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_18px_44px_rgba(16,16,20,0.08)] backdrop-blur">
      <Users class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">Play as a group</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        Use it for remote hangouts, house parties, classrooms, team icebreakers,
        and family game night.
      </p>
    </article>
  </section>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl gap-8 py-10 lg:grid-cols-[0.75fr_1fr]">
    <div class="space-y-4">
      <span class="public-kicker">Why it works</span>
      <h2 class="font-clash text-4xl font-semibold leading-tight text-neutral-950">
        Built for the moment when everyone is already in the room.
      </h2>
      <p class="text-base leading-7 text-neutral-600">
        The best online party games remove friction. Party Games keeps the host
        in control, gives every player a fast join path, and focuses each round
        on guessing, laughing, and scoring instead of account setup.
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
      <h2 class="font-clash text-3xl font-semibold leading-tight">Start the next round now.</h2>
      <p class="mt-2 max-w-2xl text-sm leading-6 text-white/70">
        Create a room, invite friends, and keep the party game flow in one browser tab.
      </p>
    </div>
    <Button href="/login" size="lg" variant="secondary" class="w-full sm:w-auto">
      Create room
      <ArrowRight />
    </Button>
  </section>
</main>
