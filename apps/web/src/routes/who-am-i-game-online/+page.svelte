<script lang="ts">
  import { page } from "$app/state";
  import { ArrowRight, Sparkles, Users } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { Button } from "$lib/ui/components/button";

  const title = "Who Am I Game Online | Party Games";
  const description =
    "Play Who Am I online with friends. Create a private room, share a code, write mystery roles, and guess the name before the round ends.";

  const faqItems = [
    {
      question: "How do you play Who Am I online?",
      answer:
        "Create a room, invite friends with a code, assign mystery roles, and let each player ask questions until they can guess who they are.",
    },
    {
      question: "Can everyone join from a phone?",
      answer:
        "Yes. The game runs in the browser, so players can join from phones, tablets, or laptops without installing an app.",
    },
    {
      question: "Is it private?",
      answer:
        "Rooms are shared by code, which keeps each Who Am I round focused on the group you invited.",
    },
  ];

  const pageSchema = $derived([
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "Who Am I Game Online",
      description,
      url: new URL("/who-am-i-game-online", page.url.origin).toString(),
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

<Seo {title} {description} path="/who-am-i-game-online" jsonLd={pageSchema} />

<main class="public-stage public-stage--landing px-4 pb-16">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>Party Games</span>
    </a>
    <Button variant="ghost" size="sm" href="/online-party-games">All games</Button>
  </nav>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-10 py-10 lg:grid-cols-[1fr_0.82fr] lg:py-16">
    <div class="flex flex-col items-start gap-7">
      <span class="public-kicker">Who Am I game</span>
      <div class="space-y-5">
        <h1 class="display-title max-w-[10ch]">Who Am I game online</h1>
        <p class="display-copy">
          Create a private room, send the code, and play the classic mystery
          identity guessing game with friends from any browser.
        </p>
      </div>
      <div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button href="/login" size="lg" class="w-full sm:w-auto">
          Create room
          <ArrowRight />
        </Button>
        <Button href="/join/DEMO42" size="lg" variant="outline" class="w-full sm:w-auto">
          Join demo
        </Button>
      </div>
    </div>

    <div class="collage-board min-h-[24rem]" aria-hidden="true">
      <div class="collage-halo"></div>
      <img class="collage-room" src="/images/props/game-room-hero.png" alt="" />
      <div class="landing-room-card">
        <div class="landing-room-card__meta">
          <span><i></i> Mystery role</span>
          <span>Round 01</span>
        </div>
        <strong>WHO?</strong>
        <div class="landing-room-card__players">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <em>4 guessing</em>
        </div>
      </div>
    </div>
  </section>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl gap-4 py-8 md:grid-cols-3">
    <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_18px_44px_rgba(16,16,20,0.08)] backdrop-blur">
      <Sparkles class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">Write mystery roles</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        Each player gets a name to guess, from famous people to custom inside jokes.
      </p>
    </article>
    <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_18px_44px_rgba(16,16,20,0.08)] backdrop-blur">
      <Users class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">Ask as a group</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        Keep the round live while friends give clues, answer questions, and watch
        each reveal.
      </p>
    </article>
    <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_18px_44px_rgba(16,16,20,0.08)] backdrop-blur">
      <ArrowRight class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">Move to the next player</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        The host can keep turns moving so the room stays focused on the next guess.
      </p>
    </article>
  </section>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl gap-8 py-10 lg:grid-cols-[0.75fr_1fr]">
    <div class="space-y-4">
      <span class="public-kicker">Questions</span>
      <h2 class="font-clash text-4xl font-semibold leading-tight text-neutral-950">
        A browser version of the classic party guessing game.
      </h2>
      <p class="text-base leading-7 text-neutral-600">
        Use it when the group wants a quick reveal game, or jump back to the
        <a href="/online-party-games" class="font-semibold text-neutral-950 underline-offset-4 hover:underline">online party games</a>
        hub for more browser game night options.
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
</main>
