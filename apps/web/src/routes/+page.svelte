<script lang="ts">
  import { Button } from "$lib/ui/components/button";
</script>

<div class="min-h-screen wrapper flex flex-col items-center justify-center px-4">
  <div class="text-center space-y-12 max-w-2xl mx-auto flex flex-col items-center">
    <h1 class="text-6xl font-bold text-white filter drop-shadow-lg md:text-8xl font-clash title-shadow">
      Party Games
    </h1>

    <p class="text-xl text-white/90 font-medium md:text-2xl subtitle font-clash w-64 md:w-128">
      Play Who Am I, Quiz, and more with friends
    </p>

    <div class="flex gap-4 mt-8">
      <Button size="lg" variant="secondary" class="w-48" href="/login">
        Sign In
      </Button>
      <Button size="lg" variant="outline" class="w-48" href="/app/dashboard">
        Dashboard
      </Button>
    </div>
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
