<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { goto } from "$app/navigation";
  import { getApiClient } from "$lib/core";
  import { createRoom } from "./room-service";

  const apiClient = getApiClient();

  let name = $state("");
  let mode = $state<"who-am-i" | "quiz">("who-am-i");
  let maxPlayers = $state(8);
  let submitting = $state(false);

  async function handleSubmit() {
    submitting = true;
    try {
      const room = await createRoom(apiClient, {
        name,
        mode,
        settings: { maxPlayers },
      });
      goto(`/app/room/${room.code}`);
    } finally {
      submitting = false;
    }
  }
</script>

<form onsubmit={handleSubmit} class="space-y-6 max-w-md">
  <div class="space-y-2">
    <Label for="name">Room Name</Label>
    <Input id="name" bind:value={name} placeholder="Friday Game Night" required />
  </div>

  <div class="space-y-2">
    <Label>Game Mode</Label>
    <div class="flex gap-3">
      <Button
        variant={mode === "who-am-i" ? "default" : "outline"}
        onclick={() => (mode = "who-am-i")}
        type="button"
      >
        Who Am I
      </Button>
      <Button
        variant={mode === "quiz" ? "default" : "outline"}
        onclick={() => (mode = "quiz")}
        type="button"
      >
        Quiz
      </Button>
    </div>
  </div>

  <div class="space-y-2">
    <Label for="maxPlayers">Max Players</Label>
    <Input id="maxPlayers" type="number" bind:value={maxPlayers} min={2} max={20} />
  </div>

  <Button type="submit" disabled={submitting || !name} class="w-full">
    {submitting ? "Creating..." : "Create Room"}
  </Button>
</form>
