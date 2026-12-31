<script lang="ts">
  import { playerColors, themes, toCss, toHex, type ThemeName } from "@partyround/tokens";
  import CatalogSection from "./catalog-section.svelte";

  type Props = {
    theme: ThemeName;
  };

  let { theme }: Props = $props();

  const roles = $derived(Object.entries(themes[theme]));
</script>

<CatalogSection
  title="Colour"
  description="Monochrome surfaces in warm neutrals, one coral accent, quiet status colours. Values are OKLCH; hex is for React Native."
>
  <div class="swatches">
    {#each roles as [role, color] (role)}
      <div class="swatch">
        <span class="swatch__chip" style:background="var(--color-{role})"></span>
        <span class="swatch__name">{role}</span>
        <span class="swatch__value">{toHex(color)} · {toCss(color)}</span>
      </div>
    {/each}
  </div>
  <div class="players">
    {#each playerColors as color, index (index)}
      <span class="player" style:background={toCss(color)}>{index + 1}</span>
    {/each}
  </div>
</CatalogSection>

<style>
  .swatches {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
    gap: var(--space-2);
  }
  .swatch {
    display: grid;
    grid-template-columns: var(--space-9) minmax(0, 1fr);
    grid-template-rows: auto auto;
    column-gap: var(--space-3);
    align-items: center;
    padding: var(--space-2) var(--card-nested-radius);
    border: 1px solid var(--color-border);
    border-radius: var(--card-nested-radius);
  }
  .swatch__chip {
    grid-row: span 2;
    width: var(--space-9);
    height: var(--space-9);
    border-radius: calc(var(--card-nested-radius) - var(--space-2));
    box-shadow: inset 0 0 0 1px var(--color-border);
  }
  .swatch__name {
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
  }
  .swatch__value {
    overflow: hidden;
    color: var(--color-foreground-subtle);
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .players {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .player {
    display: grid;
    place-items: center;
    width: var(--space-10);
    height: var(--space-10);
    border-radius: var(--pill-radius);
    color: oklch(0.2 0.01 75);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
  }
</style>
