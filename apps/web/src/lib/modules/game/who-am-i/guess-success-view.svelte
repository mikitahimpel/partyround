<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import Card from "$lib/ui/components/card/card.svelte";

  type Props = {
    guessedRole: string;
    onContinue: () => void;
  };

  let { guessedRole, onContinue }: Props = $props();
</script>

<div class="flex flex-col items-center justify-between h-full w-full">
  <h1
    class="text-5xl font-bold text-white filter drop-shadow-lg font-clash title-shadow mb-8 text-center"
  >
    Correct!
  </h1>
  <img
    class="w-60 h-60 rounded-b-4xl"
    src="/images/done.png"
    alt="Success"
  />
  <Card class="flex flex-col items-center w-full font-bold px-5 py-4 text-center mt-8">
    <p class="text-2xl">You correctly guessed your role: {guessedRole}</p>
  </Card>

  <Button
    size="lg"
    variant="secondary"
    class="w-full mt-6"
    onclick={onContinue}
  >
    Continue
  </Button>
</div>
