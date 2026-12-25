<script lang="ts">
  import { durations, springs } from "@partyround/design-tokens";
  import { Button } from "@partyround/ui/button";
  import CatalogSection from "./catalog-section.svelte";

  const springNames = Object.keys(springs);
  let moved = $state(false);
</script>

<CatalogSection
  title="Motion"
  description="Short ease-out transitions, CSS springs from Apple-style damping and response, and no motion at all for keyboard-summoned surfaces like the palette."
>
  <div class="durations">
    {#each Object.entries(durations) as [name, value] (name)}
      <span class="duration"><b>{name}</b> {value}ms</span>
    {/each}
  </div>
  <div class="springs">
    {#each springNames as name (name)}
      <div class="track">
        <span class="track__label">{name}</span>
        <span
          class="track__dot"
          class:moved
          style:transition-duration="var(--duration-spring-{name})"
          style:transition-timing-function="var(--ease-spring-{name})"
        ></span>
      </div>
    {/each}
  </div>
  <div>
    <Button variant="secondary" size="sm" onclick={() => (moved = !moved)}>Play springs</Button>
  </div>
</CatalogSection>

<style>
  .durations {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .duration {
    padding: var(--space-1) var(--space-2);
    border-radius: var(--radius-sm);
    background: var(--color-fill);
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-variant-numeric: tabular-nums;
  }
  .duration b {
    color: var(--color-foreground);
    font-weight: var(--font-weight-medium);
  }
  .springs {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .track {
    position: relative;
    display: flex;
    align-items: center;
    height: var(--space-10);
    padding: 0 var(--space-1);
    border-radius: var(--radius-full);
    background: var(--color-fill);
  }
  .track__label {
    position: absolute;
    right: var(--space-4);
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
  }
  .track__dot {
    width: var(--space-8);
    height: var(--space-8);
    border-radius: var(--radius-full);
    background: var(--color-primary);
    transition-property: transform;
  }
  .track__dot.moved {
    transform: translateX(min(24rem, 50vw));
  }
</style>
