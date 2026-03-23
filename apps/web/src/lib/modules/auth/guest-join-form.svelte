<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { joinRoomAsGuest } from "$lib/modules/room";
  import { getSessionStore, getApiClient } from "$lib/core";

  const sessionStore = getSessionStore();
  const apiClient = getApiClient();

  type Props = {
    roomCode: string;
  };

  let { roomCode }: Props = $props();
  let displayName = $state("");
  let joining = $state(false);

  async function handleSubmit() {
    joining = true;
    try {
      await joinRoomAsGuest(apiClient, sessionStore, roomCode, displayName);
    } finally {
      joining = false;
    }
  }
</script>

<form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="space-y-4">
  <div class="space-y-2 text-left">
    <Label for="displayName">Your Name</Label>
    <Input
      id="displayName"
      bind:value={displayName}
      placeholder="Enter your name"
      required
    />
  </div>

  <Button type="submit" class="w-full" size="lg" disabled={joining || !displayName}>
    {joining ? "Joining..." : "Join Game"}
  </Button>
</form>
