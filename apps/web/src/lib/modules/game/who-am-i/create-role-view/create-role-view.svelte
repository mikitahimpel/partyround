<script lang="ts">
  import { Sparkles } from "@lucide/svelte";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import * as Card from "$lib/ui/components/card";
  import { getActionsContext } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";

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
      {m.game_whoami_create_eyebrow()}
    </div>
    <Card.Title>{m.game_whoami_create_title()}</Card.Title>
    <Card.Description>{m.game_whoami_create_description()}</Card.Description>
  </Card.Header>
  <Card.Content>
    {#if submitted}
      <div class="role-submitted-state">
        <img src="/images/props/host-badge.png" alt="" aria-hidden="true" />
        <div>
          <strong>{m.game_whoami_create_submitted_title()}</strong>
          <p>{m.game_whoami_create_submitted_copy()}</p>
        </div>
      </div>
    {:else}
      <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="space-y-4">
        <div class="space-y-2">
          <Label for="role">{m.game_whoami_create_name_label()}</Label>
          <Input id="role" bind:value={roleName} placeholder={m.game_whoami_create_name_placeholder()} class="game-input" />
        </div>
        <Button type="submit" class="w-full game-submit-button" disabled={!roleName.trim()}>
          {m.game_whoami_create_submit()}
        </Button>
      </form>
    {/if}
  </Card.Content>
</Card.Root>
