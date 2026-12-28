<script lang="ts">
  import Seo from "$lib/components/seo.svelte";
  import { PublicStage } from "$lib/components/layout";
  import { getLocale } from "$lib/paraglide/runtime";
  import { legalTexts } from "./legal-texts";

  type Props = { kind: keyof typeof legalTexts; path: string };

  let { kind, path }: Props = $props();

  const text = $derived(legalTexts[kind][getLocale()]);
  // The capture group keeps each URL as its own part when a paragraph is split around it.
  const URL_SPLIT = /(https:\/\/[^\s)]*[^\s).,;])/;
  const isUrl = (part: string) => part.startsWith("https://");
  // Splits a paragraph into text and links, so a URL in a legal text can be followed.
  const parts = (paragraph: string) =>
    paragraph.split(URL_SPLIT).map((part) => ({ part, isLink: isUrl(part) }));
</script>

<Seo title={text.title} description={text.description} {path} />

<PublicStage>
  <article class="legal">
    <h1>{text.title}</h1>
    <p class="legal__updated">{text.updated}</p>
    {#each text.sections as section (section.heading)}
      <section>
        <h2>{section.heading}</h2>
        {#each section.paragraphs as paragraph, index (index)}
          <p>
            {#each parts(paragraph) as { part, isLink }, partIndex (partIndex)}
              {#if isLink}<a href={part} rel="noopener">{part}</a>{:else}{part}{/if}
            {/each}
          </p>
        {/each}
      </section>
    {/each}
  </article>
</PublicStage>

<style>
  .legal {
    width: min(100%, 44rem);
    margin-inline: auto;
    padding: var(--space-12) var(--app-shell-gutter, 1rem) var(--space-16);
    line-height: 1.6;
  }

  .legal h1 {
    margin: 0;
    font-size: var(--text-3xl);
    line-height: 1.15;
  }

  .legal__updated {
    margin-top: var(--space-2);
    color: var(--muted-foreground);
    font-size: var(--text-sm);
  }

  .legal h2 {
    margin: var(--space-8) 0 var(--space-2);
    font-size: var(--text-lg);
  }

  .legal p {
    margin: 0 0 var(--space-3);
    color: var(--muted-foreground);
  }

  .legal a {
    color: var(--foreground);
    text-decoration: underline;
    overflow-wrap: anywhere;
  }
</style>
