<script lang="ts">
  import { LayoutDashboard, LogOut } from "@lucide/svelte";
  import { Button } from "$lib/ui/components/button";
  import { getSessionStore, getApiClient } from "$lib/core";
  import { logout } from "$lib/modules/auth/auth-service";
  import LanguageSwitcher from "./language-switcher.svelte";
  import * as m from "$lib/paraglide/messages";

  const sessionStore = getSessionStore();
  const apiClient = getApiClient();

  function handleLogout() {
    logout(apiClient, sessionStore);
  }
</script>

<header class="app-topbar">
  <div class="app-topbar__inner">
    <a href="/app/dashboard" class="app-topbar__brand">
      <span class="app-topbar__brand-mark" aria-hidden="true"></span>
      <span class="app-topbar__wordmark">PartyRound</span>
    </a>
    <nav class="app-topbar__nav">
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
    height: 2rem !important;
    padding-inline: 0.65rem !important;
    font-weight: 500 !important;
    font-size: 0.8125rem !important;
    letter-spacing: -0.005em;
    color: rgba(16, 16, 20, 0.66) !important;
    gap: 0.45rem !important;
    border-radius: 0.4rem !important;
  }

  :global(.app-topbar__btn:hover) {
    color: #101014 !important;
    background: rgba(16, 16, 20, 0.045) !important;
  }

  :global(.app-topbar__icon) {
    width: 0.875rem;
    height: 0.875rem;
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
    padding: 0.75rem 0 0;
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
    padding: 0.4rem 0.55rem 0.4rem 0.7rem;
    background: rgba(255, 255, 255, 0.72);
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: var(--radius);
    box-shadow:
      0 10px 32px rgba(16, 16, 20, 0.06),
      inset 0 1px 0 rgba(255, 255, 255, 0.72);
    backdrop-filter: blur(22px);
  }

  .app-topbar__brand {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    color: #101014;
    text-decoration: none;
    white-space: nowrap;
  }

  .app-topbar__brand-mark {
    display: inline-block;
    width: 1.5rem;
    height: 1.5rem;
    background: url("/images/brand-mark.svg") no-repeat center / contain;
  }

  .app-topbar__wordmark {
    font-size: 0.95rem;
    font-weight: 620;
    letter-spacing: -0.022em;
    color: #101014;
  }

  .app-topbar__nav {
    display: flex;
    align-items: center;
    gap: 0.125rem;
  }

  .app-topbar__divider {
    width: 1px;
    height: 1.1rem;
    margin: 0 0.35rem;
    background: rgba(16, 16, 20, 0.1);
  }

  @media (max-width: 640px) {
    .app-topbar {
      padding-top: 0.7rem;
    }

    .app-topbar__inner {
      min-height: 3.35rem;
    }
  }
</style>
