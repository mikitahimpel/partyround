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
    <a href="/app/dashboard" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>PartyRound</span>
    </a>
    <div class="flex items-center gap-2">
      <Button variant="ghost" size="sm" href="/app/dashboard">
        <LayoutDashboard />
        <span class="hidden sm:inline">{m.nav_rooms()}</span>
      </Button>
      <LanguageSwitcher />
      <Button variant="ghost" size="sm" onclick={handleLogout}>
        <LogOut />
        <span class="hidden sm:inline">{m.nav_sign_out()}</span>
      </Button>
    </div>
  </div>
</header>
