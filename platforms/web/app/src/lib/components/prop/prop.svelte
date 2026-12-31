<script lang="ts">
  import { propFill, propSources, type PropName } from "./prop-fit";
  import { propSizes } from "./prop-sizes";

  type Props = {
    name: PropName;
    /** The slot's height. Without it the slot takes `--prop-slot` from its parent, so a card
     can change it per breakpoint. */
    size?: "sm" | "md" | "lg" | "xl";
    loading?: "lazy" | "eager";
    fetchpriority?: "high" | "auto";
  };

  let { name, size, loading = "lazy", fetchpriority = "auto" }: Props = $props();

  const sources = $derived(propSources(name));
  const intrinsic = $derived(propSizes[name]);
</script>

<!-- One of the 3D props in a slot of a fixed height. Every prop is trimmed to its object
     (scripts/build-props.sh), drawn to the same area whatever its proportions and stood on the
     slot's bottom edge, so props side by side share one size and one floor. -->
<span class="prop" data-size={size} style:--prop-fill={propFill(name)} aria-hidden="true">
  <picture>
    {#if sources.webp}
      <source srcset={sources.webp} type="image/webp" />
    {/if}
    <img
      src={sources.src}
      alt=""
      width={intrinsic.width}
      height={intrinsic.height}
      {loading}
      {fetchpriority}
      decoding="async"
    />
  </picture>
</span>

<style>
  .prop {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    width: 100%;
    height: var(--prop-slot, var(--prop-slot-lg));
  }

  .prop[data-size="sm"] {
    --prop-slot: var(--prop-slot-sm);
  }

  .prop[data-size="md"] {
    --prop-slot: var(--prop-slot-md);
  }

  .prop[data-size="lg"] {
    --prop-slot: var(--prop-slot-lg);
  }

  .prop[data-size="xl"] {
    --prop-slot: var(--prop-slot-xl);
  }

  picture {
    display: contents;
  }

  /* Too wide for a narrow slot, it shrinks inside its box and keeps to the floor. */
  img {
    display: block;
    width: auto;
    max-width: 100%;
    height: calc(var(--prop-slot, var(--prop-slot-lg)) * var(--prop-fill));
    object-fit: contain;
    object-position: bottom;
  }
</style>
