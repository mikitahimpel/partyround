<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import * as m from "$lib/paraglide/messages";

  const LINKS = [
    {
      href: "/app/library",
      image: "/images/props/question-card-stack.png",
      title: m.library_title,
      body: m.dashboard_prepare_library_body,
    },
    {
      href: "/app/nights",
      image: "/images/props/game-props-collage.png",
      title: m.nights_title,
      body: m.dashboard_prepare_nights_body,
    },
    {
      href: "/display",
      image: "/images/props/invite-code-tile.png",
      title: m.dashboard_prepare_screen_title,
      body: m.dashboard_prepare_screen_body,
    },
  ] as const;
</script>

<section class="prepare" aria-labelledby="prepare-title">
  <h2 class="prepare__title" id="prepare-title">{m.dashboard_prepare_heading()}</h2>
  {#each LINKS as link (link.href)}
    <a class="prepare__link" href={link.href}>
      <span class="prepare__media" aria-hidden="true">
        <img src={link.image} alt="" loading="lazy" decoding="async" />
      </span>
      <span class="prepare__text">
        <span class="prepare__name">{link.title()}</span>
        <span class="prepare__body">{link.body()}</span>
      </span>
      <ArrowRight class="prepare__arrow" aria-hidden="true" />
    </a>
  {/each}
</section>

<style>
  .prepare {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-5);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-xs);
  }

  .prepare__title {
    margin: 0 0 var(--space-2);
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
  }

  .prepare__link {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: var(--space-3);
    align-items: center;
    padding: var(--space-2);
    color: var(--color-foreground);
    border-radius: var(--radius-lg);
    transition: background-color var(--duration-fast) var(--ease-standard);
  }

  @media (hover: hover) and (pointer: fine) {
    .prepare__link:hover {
      background: var(--color-surface-raised);
    }
  }

  .prepare__media {
    position: relative;
    width: var(--space-12);
    height: var(--space-12);
    overflow: hidden;
    background: radial-gradient(ellipse at 50% 45%, oklch(0.3 0.03 50), oklch(0.18 0.006 60) 70%);
    border-radius: var(--radius-md);
  }

  .prepare__media img {
    position: absolute;
    inset: 10%;
    width: 80%;
    height: 80%;
    object-fit: contain;
  }

  .prepare__text {
    display: grid;
    gap: var(--space-0_5);
  }

  .prepare__name {
    font-weight: var(--font-weight-medium);
  }

  .prepare__body {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
  }

  .prepare :global(.prepare__arrow) {
    width: var(--space-4);
    height: var(--space-4);
    color: var(--color-foreground-muted);
  }
</style>
