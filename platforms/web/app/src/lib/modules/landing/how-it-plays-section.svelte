<script lang="ts">
  import { PublicSection } from "$lib/components/layout";
  import SectionHeading from "./section-heading.svelte";

  type Step = {
    title: string;
    copy: string;
    image: string;
    webpImage?: string;
  };

  type Props = {
    kicker: string;
    title?: string;
    steps: ReadonlyArray<Step>;
  };

  let { kicker, title, steps }: Props = $props();
</script>

<PublicSection class="how-it-plays" labelledby={title ? "how-it-plays-title" : undefined}>
  <SectionHeading id="how-it-plays-title" {kicker} {title} />
  <ol class="how-it-plays__grid">
    {#each steps as step (step.title)}
      <li class="how-it-plays__card">
        <div class="how-it-plays__media" aria-hidden="true">
          <picture>
            {#if step.webpImage}
              <source srcset={step.webpImage} type="image/webp" />
            {/if}
            <img
              src={step.image}
              alt=""
              loading="lazy"
              decoding="async"
              width="1024"
              height="1024"
            />
          </picture>
        </div>
        <h3>{step.title}</h3>
        <p>{step.copy}</p>
      </li>
    {/each}
  </ol>
</PublicSection>

<style>
  :global(.how-it-plays) {
    display: grid;
    gap: var(--space-8);
    margin-bottom: var(--space-24);
  }

  .how-it-plays__grid {
    display: grid;
    gap: var(--space-4);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  @media (min-width: 768px) {
    .how-it-plays__grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  .how-it-plays__card {
    display: grid;
    align-content: start;
    gap: var(--space-2);
    padding: var(--card-media-inset) var(--card-media-inset) var(--space-5);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
  }

  .how-it-plays__media {
    position: relative;
    aspect-ratio: 16 / 10;
    margin-bottom: var(--space-3);
    overflow: hidden;
    background: var(--color-stage);
    border-radius: var(--card-media-radius);
  }

  .how-it-plays__media picture {
    position: absolute;
    inset: var(--space-3);
  }

  .how-it-plays__media img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  h3,
  p {
    margin: 0;
    padding-inline: var(--space-2);
  }

  h3 {
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    letter-spacing: var(--text-title-3--letter-spacing);
  }

  p {
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--leading-relaxed);
  }
</style>
