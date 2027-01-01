<script lang="ts">
  import { DoorOpen, LayoutDashboard, LogOut, UserRound } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { goto } from "$app/navigation";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { credentialsAtom } from "@partyround/client-session";
  import { clearCredentials, forgetGuest, isGuest, signOutAtom, localeHref } from "$lib/core";
  import { PaletteTrigger } from "$lib/modules/command-palette";
  import LanguageSwitcher from "./language-switcher.svelte";
  import * as m from "$lib/paraglide/messages";

  const registry = getAtomRegistry();
  const signOut = useAtomAction(signOutAtom);
  const credentials = fromAtom(credentialsAtom);
  const guest = $derived(isGuest(credentials.current));

  // The local session ends even when the server could not be reached.
  async function handleLogout() {
    if (signOut.isRunning) return;
    await signOut.trigger();
    clearCredentials(registry);
    await goto(localeHref("/"));
  }

  // A guest has no server session to end: forgetting the token on this device is leaving.
  async function handleLeave() {
    forgetGuest(registry);
    await goto(localeHref("/"));
  }
</script>

<header class={["app-topbar", guest && "is-guest"]}>
  <div class="app-topbar__inner">
    <a href={guest ? localeHref("/") : "/app/dashboard"} class="app-topbar__brand">
      <span class="app-topbar__brand-mark" aria-hidden="true"></span>
      <span class="app-topbar__wordmark">PartyRound</span>
    </a>
    {#if guest}
      <nav class="app-topbar__nav">
        <Button variant="secondary" size="chrome" href={localeHref("/signup")}>
          {m.nav_create_account()}
        </Button>
        <LanguageSwitcher />
        <span class="app-topbar__divider" aria-hidden="true"></span>
        <Button
          variant="ghost"
          size="chrome"
          onclick={handleLeave}
          aria-label={m.nav_leave_room()}
          class="app-topbar__btn"
        >
          <DoorOpen class="app-topbar__icon" strokeWidth={1.75} />
          <span class="app-topbar__label">{m.nav_leave_room()}</span>
        </Button>
      </nav>
    {:else}
      <nav class="app-topbar__nav">
        <PaletteTrigger class="app-topbar__search" />
        <Button
          variant="ghost"
          size="chrome"
          href="/app/dashboard"
          aria-label={m.nav_rooms()}
          class="app-topbar__btn"
        >
          <LayoutDashboard class="app-topbar__icon" strokeWidth={1.75} />
          <span class="app-topbar__label">{m.nav_rooms()}</span>
        </Button>
        <Button
          variant="ghost"
          size="chrome"
          href="/app/account"
          aria-label={m.nav_account()}
          class="app-topbar__btn"
        >
          <UserRound class="app-topbar__icon" strokeWidth={1.75} />
          <span class="app-topbar__label">{m.nav_account()}</span>
        </Button>
        <LanguageSwitcher />
        <span class="app-topbar__divider" aria-hidden="true"></span>
        <Button
          variant="ghost"
          size="chrome"
          onclick={handleLogout}
          aria-label={m.nav_sign_out()}
          class="app-topbar__btn"
        >
          <LogOut class="app-topbar__icon" strokeWidth={1.75} />
          <span class="app-topbar__label">{m.nav_sign_out()}</span>
        </Button>
      </nav>
    {/if}
  </div>
</header>

<style>
  /* Quiet until pointed at: the header's own actions read as tools, not calls to action. */
  .app-topbar :global(.app-topbar__btn.variant-ghost:not(:hover)) {
    color: var(--color-foreground-muted);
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

  /* Solid in every state, the safe area above it included: a translucent bar let the room's
     code and its buttons show through the logo in a web view that draws no backdrop blur
     (Telegram). Fixed to the window's top, not sticky: a sticky bar jumped in iPhone web views
     while their toolbars collapsed. The layout holding it keeps --app-header-height free. */
  .app-topbar {
    position: fixed;
    top: 0;
    right: 0;
    left: 0;
    z-index: 30;
    padding-top: var(--safe-top);
    background: var(--color-background);
  }

  /* With a mouse, a shadow follows the first pixels of scroll; it paints below the bar and
     moves nothing. A phone gets no scroll-driven animation on its bar at all. */
  @media (hover: hover) and (pointer: fine) {
    @supports (animation-timeline: scroll()) {
      .app-topbar {
        animation: app-topbar-scrolled linear both;
        animation-timeline: scroll(root block);
        animation-range: 0 var(--space-6);
      }

      @keyframes app-topbar-scrolled {
        from {
          box-shadow: none;
        }
        to {
          box-shadow: var(--chrome-shadow);
        }
      }
    }
  }

  /* In a room a phone has one bar, the room's: the app's navigation steps aside (the room's
     back button leaves it), so the question and its answers start near the top. */
  @media (max-width: 639px) {
    :global(body:has(.room-page)) .app-topbar {
      display: none;
    }
  }

  .app-topbar__inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    width: min(100%, calc(var(--page-width) + 2 * var(--page-gutter)));
    height: var(--space-14);
    margin-inline: auto;
    padding-inline: var(--page-gutter);
  }

  .app-topbar__brand {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-foreground);
    white-space: nowrap;
  }

  /* On a phone the mark alone is the home link: it answers a finger-sized area, the mark
     staying where it is at the area's leading edge. */
  @media (pointer: coarse) {
    .app-topbar__brand {
      min-width: var(--touch-target);
      min-height: var(--touch-target);
    }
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

  /* On a phone the bar holds the mark and five controls (a guest's: a text button and two icons),
     so the mark alone names the brand; the wordmark stays for screen readers. */
  @media (max-width: 30rem) {
    .app-topbar__wordmark {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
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

  @media (max-width: 30rem) {
    .app-topbar__divider {
      display: none;
    }
  }
</style>
