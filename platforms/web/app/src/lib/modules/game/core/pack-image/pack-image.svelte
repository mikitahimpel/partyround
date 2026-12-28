<script lang="ts">
  import { fromAtom } from "@partyround/atom-svelte";
  import { imageSrcAtom } from "@partyround/client-session";
  import type { ImageRef } from "@partyround/schema";

  type Props = {
    image: ImageRef | undefined;
    /** Read when the picture has no alt text of its own, e.g. the item's label. */
    fallbackAlt?: string;
    class?: string;
  };

  let { image, fallbackAlt = "", class: className = "" }: Props = $props();

  const src = $derived(image === undefined ? undefined : fromAtom(imageSrcAtom(image.imageId)).current);
  let failed = $state<string | undefined>(undefined);

  // A picture that fails to load leaves the item's text layout untouched, never a broken icon.
  const visible = $derived(src !== undefined && failed !== src);
</script>

{#if visible}
  <img
    class={["pack-image", className]}
    {src}
    alt={image?.alt ?? fallbackAlt}
    decoding="async"
    draggable="false"
    onerror={() => (failed = src)}
  />
{/if}

<style>
  .pack-image {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    background: var(--color-fill);
  }
</style>
