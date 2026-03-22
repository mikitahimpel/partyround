<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { authClient } from "$lib/infra/auth";

  const session = authClient.useSession();
</script>

<div
  class="min-h-screen wrapper flex flex-col items-center justify-center px-4"
>
  <div
    class="text-center space-y-12 max-w-2xl mx-auto flex flex-col items-center"
  >
    <h1
      class="text-6xl font-bold text-white filter drop-shadow-lg md:text-8xl font-clash title-shadow"
    >
      Who am I?
    </h1>

    <p
      class="text-xl text-white/90 font-medium md:text-2xl subtitle font-clash w-64 md:w-128"
    >
      Guess the guessed role faster than your opponent
    </p>

    <div class="w-72 h-72 mx-auto md:w-128 md:h-128">
      <img
        src="/images/landing-mask.png"
        alt="Anonymous mask"
        class="w-full h-full object-contain"
        style="filter: drop-shadow(0px 10px 15px rgba(0,0,0,0.5));"
      />
    </div>

    <Button
      size="lg"
      variant="secondary"
      class="w-64 mt-6"
      href={$session.data === null ? "/login" : "/app"}
    >
      Play
    </Button>
  </div>
</div>

<style>
  .subtitle {
    text-shadow:
      -2px -2px 0 black,
      2px -2px 0 black,
      -2px 2px 0 black,
      2px 2px 0 black;
  }
</style>
