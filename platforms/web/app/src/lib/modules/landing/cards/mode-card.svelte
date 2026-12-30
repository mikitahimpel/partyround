<script lang="ts">
  import { LiveBadge } from "@partyround/ui/badge";
  import type { MarkName } from "@partyround/display-model";
  import { Mark } from "$lib/components/mark";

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

<a {href} class="mode-card">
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
  .mode-card {
    display: grid;
    align-content: start;
    gap: var(--space-3);
    padding: var(--card-media-inset) var(--card-media-inset) var(--space-6);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    transition:
      border-color var(--duration-fast) var(--ease-standard),
      background-color var(--duration-fast) var(--ease-standard),
      transform var(--duration-fast) var(--ease-out);
  }

  .mode-card:active {
    transform: scale(0.99);
  }

  @media (hover: hover) and (pointer: fine) {
    .mode-card:hover {
      background: var(--color-surface-raised);
      border-color: var(--color-border-strong);
    }
  }

  .mode-card__media {
    position: relative;
    aspect-ratio: 16 / 9;
    margin-bottom: var(--space-2);
    overflow: hidden;
    background: var(--color-stage);
    border-radius: var(--card-media-radius);
  }

  .mode-card__media picture {
    position: absolute;
    inset: var(--space-4);
  }

  .mode-card__media img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .mode-card__row,
  p,
  .mode-card__meta {
    padding-inline: var(--space-3);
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
