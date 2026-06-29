<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    kicker: string;
    title: string;
    copy?: string;
    artSrc?: string;
    artWebpSrc?: string;
    artWidth?: number | string;
    artHeight?: number | string;
    actions: Snippet;
  };

  let { kicker, title, copy, artSrc, artWebpSrc, artWidth, artHeight, actions }: Props = $props();
</script>

<section class="landing-cta">
  <div class="landing-cta__card">
    <div class="landing-cta__copy">
      <span class="landing-cta__kicker">{kicker}</span>
      <h2>{title}</h2>
      {#if copy}
        <p class="landing-cta__lede">{copy}</p>
      {/if}
      <div class="landing-cta__actions">
        {@render actions()}
      </div>
    </div>
    {#if artSrc}
      <div class="landing-cta__art" aria-hidden="true">
        <picture>
          {#if artWebpSrc}
            <source srcset={artWebpSrc} type="image/webp" />
          {/if}
          <img
            src={artSrc}
            alt=""
            width={artWidth}
            height={artHeight}
            loading="lazy"
            decoding="async"
          />
        </picture>
      </div>
    {/if}
  </div>
</section>

<style>
  .landing-cta {
    position: relative;
    z-index: 10;
    display: grid;
    width: 100%;
    max-width: 78rem;
    margin-inline: auto;
    padding: 0 clamp(1.5rem, 5vw, 3rem) 5rem;
  }

  .landing-cta__card {
    display: grid;
    align-items: center;
    gap: 1.85rem;
    grid-template-columns: 1.4fr 1fr;
    position: relative;
    overflow: hidden;
    padding: 1.65rem;
    background:
      radial-gradient(circle at 86% 30%, rgba(245, 215, 92, 0.18), transparent 12rem),
      radial-gradient(circle at 18% 14%, rgba(35, 183, 210, 0.18), transparent 14rem),
      linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: var(--radius);
    color: rgba(255, 255, 255, 0.92);
    box-shadow: 0 24px 70px rgba(16, 16, 20, 0.22);
  }

  .landing-cta__copy h2 {
    margin: 1rem 0 0;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2rem, 4vw, 3rem);
    font-weight: 600;
    line-height: 1.04;
    color: #fff;
    text-wrap: balance;
  }

  .landing-cta__kicker {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.38rem 0.7rem;
    font-size: 0.72rem;
    font-weight: 720;
    text-transform: uppercase;
    letter-spacing: 0.18em;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 999px;
    color: #fff;
  }

  .landing-cta__lede {
    margin: 0.7rem 0 0;
    max-width: 42rem;
    color: rgba(255, 255, 255, 0.7);
    font-size: 0.92rem;
    line-height: 1.55;
  }

  .landing-cta__kicker::before {
    width: 0.42rem;
    height: 0.42rem;
    content: "";
    background: #23b7d2;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(35, 183, 210, 0.18);
  }

  .landing-cta__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.625rem;
    margin-top: 1.35rem;
  }

  .landing-cta__art {
    justify-self: end;
  }

  .landing-cta__art img {
    max-width: 100%;
    max-height: 13.75rem;
  }

  @media (max-width: 768px) {
    .landing-cta__card {
      grid-template-columns: 1fr;
    }

    .landing-cta__art {
      justify-self: start;
    }
  }

  :global(.landing-cta__btn-primary) {
    border-color: transparent !important;
    background: #ffffff !important;
    color: #0a0a0a !important;
    box-shadow: none !important;
  }

  :global(.landing-cta__btn-primary:hover) {
    background: rgba(255, 255, 255, 0.9) !important;
  }

  :global(.landing-cta__btn-ghost) {
    color: rgba(255, 255, 255, 0.85) !important;
  }

  :global(.landing-cta__btn-ghost:hover) {
    background: rgba(255, 255, 255, 0.1) !important;
    color: #ffffff !important;
  }
</style>
