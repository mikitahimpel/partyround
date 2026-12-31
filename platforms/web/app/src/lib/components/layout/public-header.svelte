<script lang="ts">
  import { localeHref } from "$lib/core";
  import { page } from "$app/state";
  import { Button } from "@partyround/ui/button";
  import { PaletteTrigger } from "$lib/modules/command-palette";
  import * as m from "$lib/paraglide/messages";
  import { deLocalizeHref } from "$lib/paraglide/runtime";
  import BrandLockup from "./brand-lockup.svelte";
  import { publicGameLinks } from "./public-game-links";

  type Props = {
    variant?: "full" | "minimal";
  };
  let { variant = "full" }: Props = $props();

  const links = $derived([
    { href: "/online-party-games", label: m.public_nav_games() },
    ...publicGameLinks(),
  ]);

  const currentPath = $derived(deLocalizeHref(page.url.pathname));
  // The button for the page you are on steps back to a quiet capsule: it would only lead here
  // again. It keeps its shape, so it still reads as a control.
  const onSignIn = $derived(currentPath === "/login" || currentPath.startsWith("/login/"));
  const onSignUp = $derived(currentPath === "/signup");
</script>

<header class="public-header">
  <div class="public-header__inner">
    <BrandLockup />
    {#if variant === "full"}
      <nav class="public-header__nav" aria-label={m.public_nav_label()}>
        {#each links as link (link.href)}
          <a
            href={localeHref(link.href)}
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
        <Button
          variant="secondary"
          size="chrome"
          href={localeHref("/login")}
          rel="nofollow"
          aria-current={onSignIn ? "page" : undefined}
        >
          {m.public_nav_sign_in()}
        </Button>
        <Button
          variant={onSignUp ? "secondary" : "default"}
          size="chrome"
          href={localeHref("/signup")}
          rel="nofollow"
          aria-current={onSignUp ? "page" : undefined}
        >
          {m.public_nav_create_room()}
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
    padding-top: var(--safe-top);
    background: var(--material-bar);
    box-shadow: var(--chrome-shadow);
    -webkit-backdrop-filter: var(--material-blur);
    backdrop-filter: var(--material-blur);
  }

  /* Clear while the page is at its top; the bar material and a soft shadow once content passes
     under it, over the first few pixels of scroll. A browser without scroll timelines keeps the
     material, so the header never loses its backing. */
  @supports (animation-timeline: scroll()) {
    .public-header {
      animation: public-header-scrolled linear both;
      animation-timeline: scroll(root block);
      animation-range: 0 var(--space-6);
    }

    @keyframes public-header-scrolled {
      from {
        background: transparent;
        box-shadow: none;
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
      }
      to {
        background: var(--material-bar);
        box-shadow: var(--chrome-shadow);
        -webkit-backdrop-filter: var(--material-blur);
        backdrop-filter: var(--material-blur);
      }
    }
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

  /* "Create room" keeps its full label everywhere, so on a phone the brand drops its wordmark
     instead: the Russian "Создать комнату" needs the room at 360-430px. */
  @media (max-width: 439px) {
    .public-header__inner {
      gap: var(--space-3);
    }

    .public-header__inner :global(.brand-lockup__name) {
      display: none;
    }
  }
</style>
