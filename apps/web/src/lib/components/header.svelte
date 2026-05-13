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
    <a href="/app/dashboard" class="brand-lockup app-topbar__brand">
      <span class="brand-mark" aria-hidden="true"></span>
      <span class="app-topbar__wordmark">PartyRound</span>
    </a>
    <nav class="app-topbar__nav">
      <Button
        variant="ghost"
        size="sm"
        href="/app/dashboard"
        class="app-topbar__btn"
      >
        <LayoutDashboard class="size-3.5" strokeWidth={1.75} />
        <span class="hidden sm:inline">{m.nav_rooms()}</span>
      </Button>
      <LanguageSwitcher />
      <span class="app-topbar__divider" aria-hidden="true"></span>
      <Button
        variant="ghost"
        size="sm"
        onclick={handleLogout}
        class="app-topbar__btn"
      >
        <LogOut class="size-3.5" strokeWidth={1.75} />
        <span class="hidden sm:inline">{m.nav_sign_out()}</span>
      </Button>
    </nav>
  </div>
</header>
