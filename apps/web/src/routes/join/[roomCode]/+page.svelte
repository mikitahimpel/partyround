<script lang="ts">
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { joinRoomAsGuest } from "$lib/modules/room/room-service";

  const roomCode = page.params.roomCode;
  let displayName = $state("");
  let joining = $state(false);

  async function handleJoin() {
    joining = true;
    try {
      const result = await joinRoomAsGuest(roomCode, displayName);
      localStorage.setItem("token", result.sessionToken);
      localStorage.setItem("userId", result.userId);
      goto(`/app/room/${roomCode}`);
    } finally {
      joining = false;
    }
  }
</script>

<div class="min-h-screen flex items-center justify-center p-4">
  <div class="max-w-md w-full space-y-8 text-center">
    <h1 class="text-4xl font-bold text-white">Join Room</h1>
    <p class="text-white/60">Room code: <strong>{roomCode}</strong></p>

    <form onsubmit={handleJoin} class="space-y-4">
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

    <p class="text-sm text-white/40">
      No account needed. <a href="/signup" class="underline">Create one</a> to save your history.
    </p>
  </div>
</div>
