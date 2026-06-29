<script lang="ts">
  import { PublicKicker } from "$lib/components/layout";

  type Step = {
    num: string;
    title: string;
    copy: string;
    image: string;
    webpImage?: string;
  };

  type Props = {
    kicker: string;
    kickerVariant?: "default" | "cyan" | "yellow";
    title?: string;
    steps: Step[];
  };

  let { kicker, kickerVariant = "cyan", title, steps }: Props = $props();
</script>

<section class="landing-how">
  <div class="landing-how__head">
    <div class="landing-how__head-stack">
      <PublicKicker variant={kickerVariant}>{kicker}</PublicKicker>
      {#if title}
        <h2>{title}</h2>
      {/if}
    </div>
  </div>

  <div class="landing-how__grid">
    {#each steps as step (step.num)}
      <article class="landing-how__card" aria-label={step.title}>
        <div class="landing-how__media">
          <picture>
            {#if step.webpImage}
              <source srcset={step.webpImage} type="image/webp" />
            {/if}
            <img
              class="landing-how__image"
              src={step.image}
              alt=""
              loading="lazy"
              decoding="async"
              width="1024"
              height="1024"
            />
          </picture>
          <span class="landing-how__num">{step.num}</span>
        </div>
        <h3>{step.title}</h3>
        <p>{step.copy}</p>
      </article>
    {/each}
  </div>
</section>

<style>
  .landing-how {
    position: relative;
    z-index: 10;
    display: grid;
    gap: 1.75rem;
    width: 100%;
    max-width: 78rem;
    margin-inline: auto;
    padding: 3.75rem clamp(1.5rem, 5vw, 3rem) 5rem;
  }

  .landing-how__head {
    display: flex;
    align-items: end;
    justify-content: space-between;
    gap: 1.85rem;
    flex-wrap: wrap;
  }

  .landing-how__head-stack > :global(* + *) {
    margin-top: var(--space-4);
  }

  .landing-how__head h2 {
    margin: 0;
    max-width: 18ch;
    color: #08080a;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2rem, 4vw, 3rem);
    font-weight: 680;
    line-height: 1.04;
    letter-spacing: 0;
    text-wrap: balance;
  }

  .landing-how__grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: var(--space-4);
  }

  @media (min-width: 720px) {
    .landing-how__grid {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  @media (min-width: 1024px) {
    .landing-how__grid {
      grid-template-columns: repeat(3, 1fr);
    }
  }

  .landing-how__card {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 1.4rem;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow: 0 18px 44px rgba(16, 16, 20, 0.06);
  }

  .landing-how__media {
    position: relative;
    margin: 0 0 0.85rem;
  }

  .landing-how__image {
    display: block;
    box-sizing: border-box;
    width: 100%;
    height: auto;
    padding: 0.9rem;
    aspect-ratio: 16 / 10;
    object-fit: contain;
    background:
      radial-gradient(ellipse at 28% 32%, rgba(220, 150, 100, 0.32), transparent 58%),
      radial-gradient(ellipse at 78% 78%, rgba(90, 100, 130, 0.22), transparent 62%),
      linear-gradient(150deg, #1f1d22 0%, #0e0d11 75%);
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 0.6rem;
    box-shadow: inset 0 0 4rem rgba(8, 6, 8, 0.5);
  }

  .landing-how__num {
    position: absolute;
    top: 0.75rem;
    left: 0.9rem;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1.05rem;
    font-weight: 600;
    line-height: 1;
    color: rgba(255, 255, 255, 0.92);
    font-variant-numeric: tabular-nums;
    text-shadow: 0 1px 4px rgba(8, 6, 8, 0.45);
  }

  .landing-how__card h3 {
    margin: 0.4rem 0 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1.25rem;
    font-weight: 600;
    line-height: 1.2;
  }

  .landing-how__card p {
    margin: 0;
    color: #525258;
    font-size: 0.875rem;
    line-height: 1.55;
  }

</style>
