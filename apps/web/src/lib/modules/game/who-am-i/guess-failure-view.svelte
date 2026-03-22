<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import Card from "$lib/ui/components/card/card.svelte";

  type Props = {
    onTryAgain: () => void;
  };

  let { onTryAgain }: Props = $props();
</script>

<div class="flex flex-col items-center justify-between h-full w-full">
  <h1
    class="text-5xl font-bold text-white filter drop-shadow-lg font-clash title-shadow mb-8 text-center"
  >
    Wrong guess!
  </h1>
  <img
    class="w-60 h-60 rounded-b-4xl"
    src="/images/wrong.png"
    alt="Wrong guess"
  />
  <Card class="flex flex-col items-center w-full font-bold px-5 py-4 text-center mt-8">
    <p class="text-2xl">That's not your role.</p>
  </Card>

  <Button
    size="lg"
    variant="secondary"
    class="w-full mt-6"
    onclick={onTryAgain}
  >
    Continue
  </Button>
</div>