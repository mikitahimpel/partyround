<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import * as Card from "$lib/ui/components/card";
  import { getActionsContext, getPlayersContext } from "$lib/modules/game/core";

  const { sendAction } = getActionsContext();
  const { userId } = getPlayersContext();

  let roleName = $state("");
  let submitted = $state(false);

  function handleSubmit() {
    if (!roleName.trim()) return;
    sendAction("setup-role-name", { name: roleName.trim() });
    submitted = true;
  }
</script>

<Card.Root class="game-form-card">
  <Card.Header>
    <Card.Title>Create a Role</Card.Title>
    <Card.Description>Choose a character for another player to guess</Card.Description>
  </Card.Header>
  <Card.Content>
    {#if submitted}
      <p class="text-center text-sm font-semibold text-emerald-600">Role submitted! Waiting for other players...</p>
    {:else}
      <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="space-y-4">
        <div class="space-y-2">
          <Label for="role">Character Name</Label>
          <Input id="role" bind:value={roleName} placeholder="e.g. Albert Einstein" />
        </div>
        <Button type="submit" class="w-full" disabled={!roleName.trim()}>Submit Role</Button>
      </form>
    {/if}
  </Card.Content>
</Card.Root>
