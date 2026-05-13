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
        <Languages class="size-3.5" strokeWidth={1.75} />
        <span class="hidden sm:inline">{codes[current]}</span>
      </Button>
    {/snippet}
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end" class="min-w-[10rem]">
    {#each locales as locale (locale)}
      <a
        href={localizeHref(currentPath, { locale })}
        hreflang={locale}
        aria-current={locale === current ? "true" : undefined}
        data-sveltekit-reload
        class="data-highlighted:bg-accent data-highlighted:text-accent-foreground relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden hover:bg-accent hover:text-accent-foreground aria-[current=true]:font-semibold"
      >
        <span class="text-muted-foreground text-xs uppercase">{codes[locale]}</span>
        <span>{labels[locale]}</span>
      </a>
    {/each}
  </DropdownMenuContent>
</DropdownMenu>
