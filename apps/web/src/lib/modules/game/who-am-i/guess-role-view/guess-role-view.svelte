<script lang="ts">
  import { Search } from "@lucide/svelte";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import * as Card from "$lib/ui/components/card";
  import { getActionsContext } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";

  const { sendAction } = getActionsContext();

  let guess = $state("");

  function handleGuess() {
    if (!guess.trim()) return;
    sendAction("guess-role", { guess: guess.trim() });
  }
</script>

<Card.Root class="game-form-card">
  <Card.Header>
    <div class="game-form-card__eyebrow">
      <Search />
      {m.game_whoami_guess_eyebrow()}
    </div>
    <Card.Title>{m.game_whoami_guess_title()}</Card.Title>
    <Card.Description>{m.game_whoami_guess_description()}</Card.Description>
  </Card.Header>
  <Card.Content>
    <form onsubmit={(e) => { e.preventDefault(); handleGuess(); }} class="guess-role-form">
      <Label for="role-guess" class="guess-role-form__label">{m.game_whoami_guess_input_label()}</Label>
      <Input id="role-guess" bind:value={guess} placeholder={m.game_whoami_guess_input_placeholder()} class="game-input" />
      <Button type="submit" class="game-submit-button guess-role-form__submit" disabled={!guess.trim()}>
        {m.game_whoami_guess_submit()}
      </Button>
    </form>
  </Card.Content>
</Card.Root>

<style>
  .guess-role-form > :global(* + *) {
    margin-top: var(--space-4);
  }
  :global(.guess-role-form__label) {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }
  :global(.guess-role-form__submit) {
    width: 100%;
  }
</style>
