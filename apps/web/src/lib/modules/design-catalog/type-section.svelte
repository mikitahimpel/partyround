<script lang="ts">
  import { typeScale } from "@partyround/design-tokens";
  import CatalogSection from "./catalog-section.svelte";

  const roles = Object.entries(typeScale);
</script>

<CatalogSection
  title="Typography"
  description="Inter with optical sizing. Tracking follows size: tight on display, open on micro text."
>
  <div class="type-list">
    {#each roles as [role, style] (role)}
      <div class="type-row">
        <span class="type-row__spec">
          {role}<br />{style.sizePx}/{style.lineHeightPx} · {style.weight} · {style.trackingEm}em
        </span>
        <span
          class="type-row__sample"
          style:font-size="var(--text-{role})"
          style:line-height="var(--text-{role}--line-height)"
          style:letter-spacing="var(--text-{role}--letter-spacing)"
          style:font-weight="var(--text-{role}--font-weight)"
        >
          Who has the golden ticket?
        </span>
      </div>
    {/each}
    <div class="type-row">
      <span class="type-row__spec">tabular numerals<br />scores and timers</span>
      <span class="type-row__sample numbers">1 280 · 0:09 · 11 111</span>
    </div>
  </div>
</CatalogSection>

<style>
  .type-list {
    display: flex;
    flex-direction: column;
  }
  .type-row {
    display: grid;
    grid-template-columns: 11rem minmax(0, 1fr);
    gap: var(--space-4);
    align-items: baseline;
    padding: var(--space-3) 0;
    border-bottom: 1px solid var(--color-border);
  }
  .type-row__spec {
    color: var(--color-foreground-subtle);
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    line-height: var(--text-micro--line-height);
  }
  .type-row__sample {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .numbers {
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    letter-spacing: var(--text-title-1--letter-spacing);
    font-variant-numeric: tabular-nums;
  }
  @media (max-width: 640px) {
    .type-row {
      grid-template-columns: 1fr;
      gap: var(--space-1);
    }
  }
</style>
