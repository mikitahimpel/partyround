<script lang="ts">
  import { Check, Languages } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
  } from "@partyround/ui/menu";
  import {
    getLocale,
    locales,
    setLocale,
    type Locale,
  } from "$lib/paraglide/runtime";
  import * as m from "$lib/paraglide/messages";

  const labels: Record<Locale, string> = {
    en: "English",
    ru: "Русский",
  };

  const codes: Record<Locale, string> = {
    en: "EN",
    ru: "RU",
  };

  const current = $derived(getLocale());
</script>

<DropdownMenu>
  <DropdownMenuTrigger>
    {#snippet child({ props })}
      <Button
        {...props}
        variant="ghost"
        size="chrome"
        aria-label={m.nav_change_language()}
        class="app-topbar__btn"
      >
        <Languages class="lang-switcher__icon" strokeWidth={1.75} />
        <span class="lang-switcher__label">{codes[current]}</span>
      </Button>
    {/snippet}
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end" class="lang-switcher__menu">
    {#each locales as locale (locale)}
      <!-- setLocale stores the choice in the cookie and opens the page in that language: the
           /ru address on public pages, the same address in the app, which reads the cookie. -->
      <DropdownMenuItem
        lang={locale}
        aria-current={locale === current ? "true" : undefined}
        class="lang-switcher__option"
        onSelect={() => setLocale(locale)}
      >
        <span class="lang-switcher__code">{codes[locale]}</span>
        <span>{labels[locale]}</span>
        {#if locale === current}
          <Check class="lang-switcher__check" aria-hidden="true" />
        {/if}
      </DropdownMenuItem>
    {/each}
  </DropdownMenuContent>
</DropdownMenu>

<style>
  :global(.lang-switcher__icon) {
    width: 0.875rem;
    height: 0.875rem;
  }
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
  /* The chosen language carries a check on the trailing edge, apart from the highlight. */
  :global(.lang-switcher__check) {
    margin-left: auto;
    color: var(--color-foreground) !important;
  }
  .lang-switcher__code {
    font-size: var(--text-xs);
    color: var(--color-foreground-muted);
  }
</style>
