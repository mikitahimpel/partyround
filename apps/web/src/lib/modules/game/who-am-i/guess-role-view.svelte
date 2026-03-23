<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import * as Card from "$lib/ui/components/card";
  import { getActionsContext } from "$lib/modules/game/core";

  const { sendAction } = getActionsContext();

  let guess = $state("");

  function handleGuess() {
    if (!guess.trim()) return;
    sendAction("guess-role", { guess: guess.trim() });
  }
</script>

<Card.Root class="max-w-md mx-auto">
  <Card.Header>
    <Card.Title>Your Turn</Card.Title>
    <Card.Description>Guess who you are!</Card.Description>
  </Card.Header>
  <Card.Content>
    <form onsubmit={(e) => { e.preventDefault(); handleGuess(); }} class="space-y-4">
      <Input bind:value={guess} placeholder="Who am I?" />
      <Button type="submit" class="w-full" disabled={!guess.trim()}>Guess</Button>
    </form>
  </Card.Content>
</Card.Root>
