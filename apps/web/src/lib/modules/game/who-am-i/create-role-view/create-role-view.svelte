<script lang="ts">
  import { Sparkles } from "@lucide/svelte";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import * as Card from "$lib/ui/components/card";
  import { getActionsContext } from "$lib/modules/game/core";

  const { sendAction } = getActionsContext();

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
    <div class="game-form-card__eyebrow">
      <Sparkles />
      Secret prompt
    </div>
    <Card.Title>Create a Role</Card.Title>
    <Card.Description>Choose a character for another player to guess</Card.Description>
  </Card.Header>
  <Card.Content>
    {#if submitted}
      <div class="role-submitted-state">
        <img src="/images/props/host-badge.png" alt="" aria-hidden="true" />
        <div>
          <strong>Role submitted! Waiting for other players...</strong>
          <p>The card is sealed until the reveal.</p>
        </div>
      </div>
    {:else}
      <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="space-y-4">
        <div class="space-y-2">
          <Label for="role">Character Name</Label>
          <Input id="role" bind:value={roleName} placeholder="e.g. Albert Einstein" class="game-input" />
        </div>
        <Button type="submit" class="w-full game-submit-button" disabled={!roleName.trim()}>
          Submit Role
        </Button>
      </form>
    {/if}
  </Card.Content>
</Card.Root>
