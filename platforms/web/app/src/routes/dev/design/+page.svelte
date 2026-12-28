<script lang="ts">
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import type { ThemeName } from "@partyround/tokens";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import {
    ColorSection,
    ControlsSection,
    DisplaySection,
    MotionSection,
    OverlaySection,
    PatternsSection,
    ShapeSection,
    SizingSection,
    ThemeScope,
    TypeSection,
  } from "$lib/modules/design-catalog";

  const themeOptions = [
    { value: "dark", label: "Dark" },
    { value: "light", label: "Light" },
  ];

  const theme = $derived<ThemeName>(page.url.searchParams.get("theme") === "light" ? "light" : "dark");

  function selectTheme(value: string) {
    const url = new URL(page.url.href);
    url.searchParams.set("theme", value);
    void goto(url, { replace: true, reset: false });
  }
</script>

<svelte:head>
  <title>Design system · PartyRound</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<ThemeScope {theme} />

<main class="catalog">
  <header class="catalog__header">
    <div>
      <p class="catalog__kicker">@partyround/tokens · @partyround/ui</p>
      <h1>Design system</h1>
    </div>
    <SegmentedControl
      label="Theme"
      options={themeOptions}
      value={theme}
      onValueChange={selectTheme}
    />
  </header>
  <ColorSection {theme} />
  <TypeSection />
  <ShapeSection />
  <MotionSection />
  <SizingSection />
  <ControlsSection />
  <PatternsSection />
  <DisplaySection />
  <OverlaySection />
</main>

<style>
  .catalog {
    width: min(100% - var(--space-8), 64rem);
    margin: 0 auto;
    padding: var(--space-12) 0 var(--space-24);
  }
  .catalog__header {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4);
    align-items: end;
    justify-content: space-between;
    padding-bottom: var(--space-10);
  }
  .catalog__kicker {
    margin: 0 0 var(--space-2);
    color: var(--color-foreground-subtle);
    font-family: var(--font-mono);
    font-size: var(--text-caption);
  }
  h1 {
    margin: 0;
    font-size: var(--text-display);
    font-weight: var(--text-display--font-weight);
    line-height: var(--text-display--line-height);
    letter-spacing: var(--text-display--letter-spacing);
  }
</style>
