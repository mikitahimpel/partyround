<script lang="ts">
  import { radii, spacingPx, spacingSteps } from "@partyround/tokens";
  import CatalogSection from "./catalog-section.svelte";

  const MAX_SHOWN_STEP = 16;
  const steps = spacingSteps.filter((step) => step > 0 && step <= MAX_SHOWN_STEP);
  const radiusNames = Object.keys(radii).filter((name) => name !== "full");
  const elevations = ["xs", "sm", "md", "lg", "xl"] as const;

  function stepName(step: number): string {
    return String(step).replace(".", "_");
  }
</script>

<CatalogSection
  title="Space, radius, elevation"
  description="A 4px grid. Nested shapes subtract their inset from the parent radius so curves stay concentric."
>
  <div class="spacing">
    {#each steps as step (step)}
      <div class="spacing__row">
        <span class="spacing__label">{stepName(step)} · {spacingPx(step)}px</span>
        <span class="spacing__bar" style:width="var(--space-{stepName(step)})"></span>
      </div>
    {/each}
  </div>
  <div class="radii">
    {#each radiusNames as name (name)}
      <div
        class="radius"
        style:border-radius="var(--radius-{name})"
        style:padding="var(--radius-{name})"
      >
        <span>{name}</span>
      </div>
    {/each}
    <div class="nested">
      <div class="nested__inner">lg − 8</div>
    </div>
  </div>
  <div class="elevations">
    {#each elevations as level (level)}
      <div class="elevation" style:box-shadow="var(--shadow-edge), var(--shadow-{level})">
        {level}
      </div>
    {/each}
  </div>
</CatalogSection>

<style>
  .spacing {
    display: flex;
    flex-direction: column;
    gap: var(--space-1_5);
  }
  .spacing__row {
    display: grid;
    grid-template-columns: 7rem minmax(0, 1fr);
    align-items: center;
  }
  .spacing__label,
  .radius span {
    color: var(--color-foreground-subtle);
    font-family: var(--font-mono);
    font-size: var(--text-micro);
  }
  .spacing__bar {
    height: var(--space-2);
    border-radius: var(--radius-full);
    background: var(--color-accent);
  }
  .radii,
  .elevations {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }
  .radius,
  .nested {
    display: grid;
    place-items: end start;
    width: var(--space-20);
    height: var(--space-20);
    padding: var(--space-2);
    border: 1px solid var(--color-border-strong);
    background: var(--color-fill);
  }
  /* A radius specimen draws only its outline, so it never reads as a field. */
  .radius {
    background: none;
  }
  .nested {
    place-items: stretch;
    border-radius: var(--radius-lg);
  }
  .nested__inner {
    display: grid;
    place-items: center;
    border-radius: calc(var(--radius-lg) - var(--space-2));
    background: var(--color-accent-soft);
    color: var(--color-accent-text);
    font-size: var(--text-micro);
  }
  .elevation {
    display: grid;
    place-items: center;
    width: var(--space-28);
    height: var(--space-20);
    border-radius: var(--radius-lg);
    background: var(--color-surface-raised);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }
</style>
