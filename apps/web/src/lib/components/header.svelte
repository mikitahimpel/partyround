<script lang="ts">
  import { LayoutDashboard, LogOut } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { goto } from "$app/navigation";
  import { getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { clearCredentials, signOutAtom } from "$lib/core";
  import { PaletteTrigger } from "$lib/modules/command-palette";
  import LanguageSwitcher from "./language-switcher.svelte";
  import * as m from "$lib/paraglide/messages";

  const registry = getAtomRegistry();
  const signOut = useAtomAction(signOutAtom);

  // The local session ends even when the server could not be reached.
  async function handleLogout() {
    if (signOut.isRunning) return;
    await signOut.trigger();
    clearCredentials(registry);
    await goto("/");
  }
</script>

<header class="app-topbar">
  <div class="app-topbar__inner">
    <a href="/app/dashboard" class="app-topbar__brand">
      <span class="app-topbar__brand-mark" aria-hidden="true"></span>
      <span class="app-topbar__wordmark">PartyRound</span>
    </a>
    <nav class="app-topbar__nav">
      <PaletteTrigger class="app-topbar__search" />
      <Button
        variant="ghost"
        size="sm"
        href="/app/dashboard"
        aria-label={m.nav_rooms()}
        class="app-topbar__btn"
      >
        <LayoutDashboard class="app-topbar__icon" strokeWidth={1.75} />
        <span class="app-topbar__label">{m.nav_rooms()}</span>
      </Button>
      <LanguageSwitcher />
      <span class="app-topbar__divider" aria-hidden="true"></span>
      <Button
        variant="ghost"
        size="sm"
        onclick={handleLogout}
        aria-label={m.nav_sign_out()}
        class="app-topbar__btn"
      >
        <LogOut class="app-topbar__icon" strokeWidth={1.75} />
        <span class="app-topbar__label">{m.nav_sign_out()}</span>
      </Button>
    </nav>
  </div>
</header>

<style>
  :global(.app-topbar__btn) {
    height: var(--space-8) !important;
    padding-inline: var(--space-2_5) !important;
    color: var(--color-foreground-muted) !important;
    font-size: var(--text-callout) !important;
    gap: var(--space-2) !important;
  }

  :global(.app-topbar__btn:hover) {
    color: var(--color-foreground) !important;
    background: var(--color-fill) !important;
  }

  :global(.app-topbar__icon) {
    width: 0.875rem;
    height: 0.875rem;
  }

  :global(.app-topbar__search) {
    margin-right: var(--space-1);
  }

  .app-topbar__label {
    display: none;
  }

  @media (min-width: 640px) {
    .app-topbar__label {
      display: inline;
    }
  }

  .app-topbar {
    position: sticky;
    top: 0;
    z-index: 30;
    padding-top: var(--space-3);
  }

  .app-topbar__inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: min(
      calc(100% - var(--app-shell-gutter, 1rem) - var(--app-shell-gutter, 1rem)),
      var(--app-shell-max-width, 64rem)
    );
    min-height: 3.25rem;
    margin-inline: auto;
    padding: var(--space-1_5) var(--space-2) var(--space-1_5) var(--space-3);
    background: color-mix(in oklch, var(--color-surface-raised) 80%, transparent);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-edge), var(--shadow-md);
    backdrop-filter: blur(20px) saturate(160%);
  }

  .app-topbar__brand {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-foreground);
    white-space: nowrap;
  }

  .app-topbar__brand-mark {
    display: inline-block;
    width: 1.5rem;
    height: 1.5rem;
    background: url("/images/brand-mark.svg") no-repeat center / contain;
  }

  .app-topbar__wordmark {
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--text-title-3--letter-spacing);
  }

  .app-topbar__nav {
    display: flex;
    align-items: center;
    gap: var(--space-0_5);
  }

  .app-topbar__divider {
    width: 1px;
    height: 1.125rem;
    margin: 0 var(--space-1_5);
    background: var(--color-border);
  }
</style>
