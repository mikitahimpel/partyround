<script lang="ts">
  import { page } from "$app/state";

  type JsonLd = Record<string, unknown> | ReadonlyArray<Record<string, unknown>>;

  type Props = {
    title: string;
    description: string;
    path?: string;
    image?: string;
    type?: "website" | "article";
    noindex?: boolean;
    jsonLd?: JsonLd;
  };

  let {
    title,
    description,
    path,
    image = "/images/props/game-props-collage.png",
    type = "website",
    noindex = false,
    jsonLd,
  }: Props = $props();

  const siteName = "PartyRound";
  const canonicalUrl = $derived(new URL(path ?? page.url.pathname, page.url.origin).toString());
  const imageUrl = $derived(new URL(image, page.url.origin).toString());
  const robots = $derived(noindex ? "noindex, nofollow, noarchive" : "index, follow");
  const jsonLdItems = $derived(
    !jsonLd ? [] : Array.isArray(jsonLd) ? jsonLd : [jsonLd],
  );

  const serializeJsonLd = (item: Record<string, unknown>) =>
    JSON.stringify(item).replaceAll("<", "\\u003c");
  const jsonLdScriptOpen = '<script type="application/ld+json">';
  const jsonLdScriptClose = "</scr" + "ipt>";
  const renderJsonLdScript = (item: Record<string, unknown>) =>
    jsonLdScriptOpen + serializeJsonLd(item) + jsonLdScriptClose;
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <meta name="robots" content={robots} />
  <link rel="canonical" href={canonicalUrl} />

  <meta property="og:site_name" content={siteName} />
  <meta property="og:type" content={type} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={canonicalUrl} />
  <meta property="og:image" content={imageUrl} />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content={imageUrl} />

  {#each jsonLdItems as item}
    {@html renderJsonLdScript(item)}
  {/each}
</svelte:head>
