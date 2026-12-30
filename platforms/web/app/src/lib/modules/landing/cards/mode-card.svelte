<script lang="ts">
  import { LiveBadge } from "@partyround/ui/badge";
  import type { MarkName } from "@partyround/display-model";
  import { Mark } from "$lib/components/mark";
  import { pointerParallax } from "@partyround/ui/motion";

  type Props = {
    mark: MarkName;
    href: string;
    title: string;
    body: string;
    players: string;
    duration: string;
    pill: string;
    image: string;
    webpImage?: string;
  };

  let { mark, href, title, body, players, duration, pill, image, webpImage }: Props = $props();
</script>

<a {href} class="mode-card" data-reveal {@attach pointerParallax({ target: "img" })}>
  <div class="mode-card__media" aria-hidden="true">
    <picture>
      {#if webpImage}
        <source srcset={webpImage} type="image/webp" />
      {/if}
      <img src={image} alt="" loading="lazy" decoding="async" width="1024" height="1024" />
    </picture>
  </div>
  <div class="mode-card__row">
    <span class="mode-card__name">
      <Mark name={mark} size="var(--space-10)" />
      <h3>{title}</h3>
    </span>
    <LiveBadge>{pill}</LiveBadge>
  </div>
  <p>{body}</p>
  <div class="mode-card__meta">
    <span>{players}</span>
    <span aria-hidden="true">·</span>
    <span>{duration}</span>
  </div>
</a>

<style>
  /* A link card: it lifts under the pointer (the shadow grows) and shrinks on press with a
     tighter shadow, then springs back. */
  .mode-card {
    display: grid;
    align-content: start;
    gap: var(--space-3);
    padding: var(--card-padding);
    color: inherit;
    text-decoration: none;
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
    transition: var(--press-release);
  }

  @media (hover: hover) and (pointer: fine) {
    .mode-card:hover {
      box-shadow: var(--card-elevation-hero);
      transform: translateY(calc(-1 * var(--space-1)));
    }
  }

  .mode-card:active {
    box-shadow: var(--face-elevation-pressed);
    transform: scale(var(--press-scale));
    transition:
      transform var(--duration-press) var(--ease-out),
      box-shadow var(--duration-press) var(--ease-out);
  }

  /* The prop stands on the card itself; a box of its own would be a card inside the card. */
  .mode-card__media {
    aspect-ratio: 16 / 10;
    margin-bottom: var(--space-2);
  }

  .mode-card__media picture {
    display: block;
    height: 100%;
  }

  .mode-card__media img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .mode-card__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .mode-card__name {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  h3 {
    margin: 0;
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    letter-spacing: var(--text-title-2--letter-spacing);
  }

  p {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--leading-relaxed);
  }

  .mode-card__meta {
    display: flex;
    gap: var(--space-2);
    color: var(--color-foreground-subtle);
    font-size: var(--text-callout);
  }
</style>
