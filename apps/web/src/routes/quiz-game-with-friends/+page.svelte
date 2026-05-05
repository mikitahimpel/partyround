<script lang="ts">
  import { page } from "$app/state";
  import { ArrowRight, Sparkles, Trophy, Users } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { Button } from "$lib/ui/components/button";

  const title = "Quiz Game With Friends Online | Party Games";
  const description =
    "Host a quiz game with friends online. Create a room, generate questions, invite players, and run a live browser trivia round.";

  const faqItems = [
    {
      question: "Can I host a quiz game online?",
      answer:
        "Yes. Create a room, configure the quiz, and invite friends with a code so everyone can answer from their browser.",
    },
    {
      question: "Does it support teams?",
      answer:
        "Quiz rooms are built for group play, including team-style scoring flows for parties, classrooms, and remote game night.",
    },
    {
      question: "Do players need accounts?",
      answer:
        "Guests can join a room with a code. Host accounts are used to create and manage saved rooms.",
    },
  ];

  const pageSchema = $derived([
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "Quiz Game With Friends Online",
      description,
      url: new URL("/quiz-game-with-friends", page.url.origin).toString(),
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

<Seo {title} {description} path="/quiz-game-with-friends" jsonLd={pageSchema} />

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
      <span class="public-kicker">Quiz game</span>
      <div class="space-y-5">
        <h1 class="display-title max-w-[10ch]">Quiz game with friends online</h1>
        <p class="display-copy">
          Host a live trivia room, invite players with a code, and run fast quiz
          rounds from the browser.
        </p>
      </div>
      <div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button href="/login" size="lg" class="w-full sm:w-auto">
          Create quiz room
          <ArrowRight />
        </Button>
        <Button href="/join/DEMO42" size="lg" variant="outline" class="w-full sm:w-auto">
          Join demo
        </Button>
      </div>
    </div>

    <div class="collage-board min-h-[24rem]" aria-hidden="true">
      <div class="collage-halo"></div>
      <img class="collage-room" src="/images/props/question-card-stack.png" alt="" />
      <div class="landing-room-card">
        <div class="landing-room-card__meta">
          <span><i></i> Quiz room</span>
          <span>Q1</span>
        </div>
        <strong>TRIVIA</strong>
        <div class="landing-room-card__players">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <em>4 answering</em>
        </div>
      </div>
    </div>
  </section>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl gap-4 py-8 md:grid-cols-3">
    <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_18px_44px_rgba(16,16,20,0.08)] backdrop-blur">
      <Sparkles class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">Generate questions</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        Build quiz rounds around the topic, difficulty, and answer format your
        group wants.
      </p>
    </article>
    <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_18px_44px_rgba(16,16,20,0.08)] backdrop-blur">
      <Users class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">Invite the room</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        Share a code and let players answer from their own phones during the live round.
      </p>
    </article>
    <article class="rounded-lg border border-neutral-950/10 bg-white/70 p-5 shadow-[0_18px_44px_rgba(16,16,20,0.08)] backdrop-blur">
      <Trophy class="mb-4 size-5 text-neutral-950" />
      <h2 class="font-clash text-2xl font-semibold leading-tight">Score the group</h2>
      <p class="mt-3 text-sm leading-6 text-neutral-600">
        Keep track of answers and scores so the room can move through each question.
      </p>
    </article>
  </section>

  <section class="relative z-10 mx-auto grid w-full max-w-6xl gap-8 py-10 lg:grid-cols-[0.75fr_1fr]">
    <div class="space-y-4">
      <span class="public-kicker">Questions</span>
      <h2 class="font-clash text-4xl font-semibold leading-tight text-neutral-950">
        A live quiz room for game night, classes, and team icebreakers.
      </h2>
      <p class="text-base leading-7 text-neutral-600">
        Use it when your group wants a faster trivia flow, or return to the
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
