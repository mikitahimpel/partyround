<script lang="ts">
  type Props = {
    href: string;
    title: string;
    body: string;
    players: string;
    duration: string;
    pill: string;
    image: string;
    webpImage?: string;
  };

  let { href, title, body, players, duration, pill, image, webpImage }: Props = $props();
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
    <h3>{title}</h3>
    <span class="mode-card__pill">{pill}</span>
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
    padding: var(--space-3) var(--space-3) var(--space-6);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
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
    background: radial-gradient(ellipse at 50% 45%, oklch(0.3 0.03 50), oklch(0.18 0.006 60) 70%);
    border-radius: var(--radius-lg);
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

  h3 {
    margin: 0;
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    letter-spacing: var(--text-title-2--letter-spacing);
  }

  .mode-card__pill {
    padding: var(--space-0_5) var(--space-2);
    color: var(--color-success);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    background: var(--color-success-soft);
    border-radius: var(--radius-full);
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
