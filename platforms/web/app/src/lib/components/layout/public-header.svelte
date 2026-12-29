<script lang="ts">
  import { page } from "$app/state";
  import { Button } from "@partyround/ui/button";
  import { PaletteTrigger } from "$lib/modules/command-palette";
  import * as m from "$lib/paraglide/messages";
  import { deLocalizeHref } from "$lib/paraglide/runtime";
  import BrandLockup from "./brand-lockup.svelte";

  type Props = {
    variant?: "full" | "minimal";
  };
  let { variant = "full" }: Props = $props();

  const links = $derived([
    { href: "/online-party-games", label: m.public_nav_games() },
    { href: "/who-am-i-game-online", label: m.public_footer_who_am_i() },
    { href: "/quiz-game-with-friends", label: m.public_footer_quiz() },
    { href: "/signal-word-game", label: m.public_footer_signal() },
  ]);

  const currentPath = $derived(deLocalizeHref(page.url.pathname));
</script>

<header class="public-header">
  <div class="public-header__inner">
    <BrandLockup />
    {#if variant === "full"}
      <nav class="public-header__nav" aria-label={m.public_nav_label()}>
        {#each links as link (link.href)}
          <a
            href={link.href}
            class="public-header__link"
            aria-current={currentPath === link.href ? "page" : undefined}
          >
            {link.label}
          </a>
        {/each}
      </nav>
    {/if}
    <div class="public-header__actions">
      <PaletteTrigger />
      {#if variant === "full"}
        <Button variant="ghost" size="sm" href="/login" rel="nofollow">
          {m.public_nav_sign_in()}
        </Button>
        <Button size="sm" href="/signup" rel="nofollow" aria-label={m.public_nav_create_room()}>
          <span class="public-header__create-full">{m.public_nav_create_room()}</span>
          <span class="public-header__create-short">{m.public_nav_create_room_short()}</span>
        </Button>
      {/if}
    </div>
  </div>
</header>

<style>
  .public-header {
    position: sticky;
    top: 0;
    z-index: 40;
    background: color-mix(in oklch, var(--color-background) 82%, transparent);
    border-bottom: 1px solid var(--color-border);
    backdrop-filter: blur(16px) saturate(160%);
  }

  @media (prefers-reduced-transparency: reduce) {
    .public-header {
      background: var(--color-background);
      backdrop-filter: none;
    }
  }

  .public-header__inner {
    display: flex;
    align-items: center;
    gap: var(--space-6);
    width: min(100%, var(--public-content-width, 76rem));
    height: var(--public-header-height, 3.5rem);
    margin-inline: auto;
    padding-inline: var(--public-gutter, 1rem);
  }

  .public-header__nav {
    display: none;
    align-items: center;
    gap: var(--space-1);
  }

  .public-header__link {
    padding: var(--space-1_5) var(--space-2_5);
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
    letter-spacing: var(--text-body--letter-spacing);
    border-radius: var(--control-radius);
    transition:
      color var(--duration-fast) var(--ease-standard),
      background-color var(--duration-fast) var(--ease-standard);
  }

  .public-header__link[aria-current="page"] {
    color: var(--color-foreground);
  }

  @media (hover: hover) and (pointer: fine) {
    .public-header__link:hover {
      color: var(--color-foreground);
      background: var(--color-fill);
    }
  }

  .public-header__actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-left: auto;
  }

  @media (min-width: 900px) {
    .public-header__nav {
      display: flex;
    }
  }

  .public-header__create-short {
    display: none;
  }

  /* The full Russian label pushes the button past the edge of a 390px phone, and at 360px the
     short one fits only with a tighter gap after the brand. */
  @media (max-width: 479px) {
    .public-header__inner {
      gap: var(--space-3);
    }

    .public-header__create-full {
      display: none;
    }

    .public-header__create-short {
      display: inline;
    }
  }
</style>
