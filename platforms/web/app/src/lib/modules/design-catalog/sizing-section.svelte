<script lang="ts">
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import { Select } from "@partyround/ui/select";
  import CatalogSection from "./catalog-section.svelte";
  import Specimen from "./specimen.svelte";

  type Role = { readonly name: string; readonly use: string };

  const ROLES: ReadonlyArray<Role> = [
    { name: "--control-height-sm / md / lg", use: "28 / 36 / 44px; md is 44px on touch" },
    { name: "--control-radius", use: "every button, input, select, textarea and track" },
    { name: "--control-inset", use: "track to thumb; thumb radius is the track's minus it" },
    { name: "--card-radius · --card-padding · --card-gap", use: "every card and section" },
    { name: "--card-nested-radius", use: "tiles and alerts inside a card" },
    { name: "--pill-radius · --badge-radius", use: "chips and avatars · status badges" },
    { name: "--field-gap · --form-gap", use: "label to control · field to field" },
    { name: "--page-gutter · --page-top · --page-bottom", use: "app page insets" },
    { name: "--row-height", use: "list rows, their skeletons and empty rows" },
  ];

  const SIZES = ["sm", "md", "lg"] as const;
  const BUTTON_SIZE = { sm: "sm", md: "default", lg: "lg" } as const;
  const options = [
    { value: "en", label: "English" },
    { value: "ru", label: "Русский" },
  ];
</script>

<CatalogSection
  title="Component tokens"
  description="Primitives given one job each, in @partyround/ui/foundation.css. Components and pages use these names; a raw radius or colour in a style block fails the style-token test."
>
  <dl class="roles">
    {#each ROLES as role (role.name)}
      <div class="role">
        <dt>{role.name}</dt>
        <dd>{role.use}</dd>
      </div>
    {/each}
  </dl>
  {#each SIZES as size (size)}
    <Specimen label="Controls · {size}">
      <div class="row">
        <Button size={BUTTON_SIZE[size]}>Button</Button>
        <Button size={BUTTON_SIZE[size]} variant="secondary">Secondary</Button>
        {#if size !== "lg"}
          <SegmentedControl label="Language {size}" {options} {size} />
          <span class="row__select"><Select size={size}><option>Select</option></Select></span>
        {/if}
      </div>
    </Specimen>
  {/each}
  <Specimen label="Input beside its action">
    <div class="pair">
      <Input placeholder="Space, the 90s, film quotes" />
      <Button variant="secondary">Generate</Button>
    </div>
  </Specimen>
</CatalogSection>

<style>
  .roles {
    display: grid;
    gap: var(--space-2);
    margin: 0;
  }
  .role {
    display: grid;
    grid-template-columns: minmax(0, 20rem) minmax(0, 1fr);
    gap: var(--space-4);
  }
  dt {
    color: var(--color-foreground);
    font-family: var(--font-mono);
    font-size: var(--text-caption);
  }
  dd {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
  }
  .row__select {
    width: 9rem;
  }
  .pair {
    display: flex;
    gap: var(--space-2);
    width: min(100%, 28rem);
  }
  @media (max-width: 640px) {
    .role {
      grid-template-columns: 1fr;
      gap: var(--space-0_5);
    }
  }
</style>
