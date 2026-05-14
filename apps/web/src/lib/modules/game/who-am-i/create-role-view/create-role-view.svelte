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
      <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="create-role-form">
        <div class="create-role-form__field">
          <Label for="role">{m.game_whoami_create_name_label()}</Label>
          <Input id="role" bind:value={roleName} placeholder={m.game_whoami_create_name_placeholder()} class="game-input" />
        </div>
        <Button type="submit" class="game-submit-button create-role-form__submit" disabled={!roleName.trim()}>
          {m.game_whoami_create_submit()}
        </Button>
      </form>
    {/if}
  </Card.Content>
</Card.Root>

<style>
  .create-role-form > :global(* + *) {
    margin-top: var(--space-4);
  }
  .create-role-form__field > :global(* + *) {
    margin-top: var(--space-2);
  }
  :global(.create-role-form__submit) {
    width: 100%;
  }

  .role-submitted-state {
    display: flex;
    align-items: center;
    gap: 0.92rem;
    padding: 1rem;
    color: #101014;
    background:
      radial-gradient(circle at 100% 0%, rgba(35, 183, 210, 0.08), transparent 8rem),
      rgba(16, 185, 129, 0.08);
    border: 1px solid rgba(16, 185, 129, 0.18);
    border-radius: var(--radius);
  }

  .role-submitted-state img {
    width: 3rem;
    flex-shrink: 0;
    filter: drop-shadow(0 12px 18px rgba(16, 16, 20, 0.1));
  }

  .role-submitted-state strong {
    display: block;
    color: #047857;
    font-size: 0.95rem;
    font-weight: 780;
  }

  .role-submitted-state p {
    margin-top: 0.16rem;
    color: rgba(16, 16, 20, 0.54);
    font-size: 0.84rem;
    line-height: 1.4;
  }
</style>
