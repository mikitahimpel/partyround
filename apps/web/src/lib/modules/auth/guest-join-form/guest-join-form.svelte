<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { joinRoomAsGuest } from "$lib/modules/room";
  import { getSessionStore, getApiClient } from "$lib/core";
  import * as m from "$lib/paraglide/messages";

  const sessionStore = getSessionStore();
  const apiClient = getApiClient();

  type Props = {
    roomCode: string;
  };

  let { roomCode }: Props = $props();
  let displayName = $state("");
  let joining = $state(false);

  async function handleSubmit() {
    const trimmedName = displayName.trim();
    if (joining || !trimmedName) return;

    joining = true;
    try {
      await joinRoomAsGuest(apiClient, sessionStore, roomCode, trimmedName);
    } finally {
      joining = false;
    }
  }
</script>

<form onsubmit={(e) => { e.preventDefault(); void handleSubmit(); }} class="space-y-5">
  <div class="space-y-2 text-left">
    <Label for="displayName">{m.auth_guest_join_name_label()}</Label>
    <Input
      id="displayName"
      bind:value={displayName}
      placeholder={m.auth_guest_join_name_placeholder()}
      required
    />
  </div>

  <Button
    type="button"
    onclick={handleSubmit}
    class="join-submit-button w-full"
    size="lg"
    disabled={joining || !displayName.trim()}
  >
    {joining ? m.auth_guest_join_submit_loading() : m.auth_guest_join_submit()}
    <ArrowRight />
  </Button>
</form>
