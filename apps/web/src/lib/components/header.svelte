<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { getSessionStore, getApiClient } from "$lib/core";
  import { logout } from "$lib/modules/auth/auth-service";

  const sessionStore = getSessionStore();
  const apiClient = getApiClient();

  function handleLogout() {
    logout(apiClient, sessionStore);
  }
</script>

<div class="flex flex-row items-center justify-between px-4 py-2 md:px-6">
  <a href="/app/dashboard" class="text-lg font-bold text-white">Party Games</a>
  <div class="flex items-center gap-2">
    <Button variant="ghost" size="sm" href="/app/dashboard">Dashboard</Button>
    <Button variant="ghost" size="sm" onclick={handleLogout}>Logout</Button>
  </div>
</div>
