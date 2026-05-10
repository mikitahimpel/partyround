<script lang="ts">
  import { Search } from "@lucide/svelte";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import * as Card from "$lib/ui/components/card";
  import { getActionsContext } from "$lib/modules/game/core";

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
      Final answer
    </div>
    <Card.Title>Your Turn</Card.Title>
    <Card.Description>Guess who you are!</Card.Description>
  </Card.Header>
  <Card.Content>
    <form onsubmit={(e) => { e.preventDefault(); handleGuess(); }} class="space-y-4">
      <Label for="role-guess" class="sr-only">Your guess</Label>
      <Input id="role-guess" bind:value={guess} placeholder="Who am I?" class="game-input" />
      <Button type="submit" class="w-full game-submit-button" disabled={!guess.trim()}>
        Guess
      </Button>
    </form>
  </Card.Content>
</Card.Root>
