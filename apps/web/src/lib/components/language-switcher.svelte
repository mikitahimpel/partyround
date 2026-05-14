<script lang="ts">
  import { Languages } from "@lucide/svelte";
  import { page } from "$app/state";
  import { Button } from "$lib/ui/components/button";
  import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
  } from "$lib/ui/components/dropdown-menu";
  import {
    getLocale,
    locales,
    localizeHref,
    type Locale,
  } from "$lib/paraglide/runtime";

  const labels: Record<Locale, string> = {
    en: "English",
    ru: "Русский",
  };

  const codes: Record<Locale, string> = {
    en: "EN",
    ru: "RU",
  };

  const current = $derived(getLocale());
  const currentPath = $derived(page.url.pathname + page.url.search);
</script>

<DropdownMenu>
  <DropdownMenuTrigger>
    {#snippet child({ props })}
      <Button
        {...props}
        variant="ghost"
        size="sm"
        aria-label="Change language"
        class="app-topbar__btn"
      >
        <Languages class="app-topbar__icon" strokeWidth={1.75} />
        <span class="lang-switcher__label">{codes[current]}</span>
      </Button>
    {/snippet}
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end" class="lang-switcher__menu">
    {#each locales as locale (locale)}
      <a
        href={localizeHref(currentPath, { locale })}
        hreflang={locale}
        aria-current={locale === current ? "true" : undefined}
        data-sveltekit-reload
        class="lang-switcher__option"
      >
        <span class="lang-switcher__code">{codes[locale]}</span>
        <span>{labels[locale]}</span>
      </a>
    {/each}
  </DropdownMenuContent>
</DropdownMenu>

<style>
  .lang-switcher__label {
    display: none;
  }
  @media (min-width: 640px) {
    .lang-switcher__label {
      display: inline;
    }
  }
  :global(.lang-switcher__menu) {
    min-width: 10rem;
  }
  .lang-switcher__option {
    position: relative;
    display: flex;
    cursor: default;
    user-select: none;
    align-items: center;
    gap: var(--space-2);
    border-radius: var(--radius-sm);
    padding: var(--space-1_5) var(--space-2);
    font-size: var(--text-sm);
    outline: none;
  }
  .lang-switcher__option:hover {
    background: var(--accent);
    color: var(--accent-foreground);
  }
  :global(.lang-switcher__option[data-highlighted]) {
    background: var(--accent);
    color: var(--accent-foreground);
  }
  .lang-switcher__option[aria-current="true"] {
    font-weight: var(--font-semibold);
  }
  .lang-switcher__code {
    font-size: var(--text-xs);
    text-transform: uppercase;
    color: var(--muted-foreground);
  }
</style>
