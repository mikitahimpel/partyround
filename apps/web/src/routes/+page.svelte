<script lang="ts">
  import { Button } from "$lib/ui/components/button";
</script>

<svelte:head>
  <link
    href="https://api.fontshare.com/v2/css?f[]=clash-display@400,700,500,600&display=swap"
    rel="stylesheet"
  />
</svelte:head>

<div class="min-h-screen wrapper flex flex-col items-center justify-center px-4">
  <div class="text-center space-y-12 max-w-2xl mx-auto flex flex-col items-center">
    <h1 class="text-6xl font-bold text-white filter drop-shadow-lg md:text-8xl font-clash title">
      Who am I?
    </h1>
    
    <p class="text-xl text-white/90 font-medium md:text-2xl subtitle font-clash w-64 md:w-128">
      Guess the guessed role faster than your opponent
    </p>

    <div class="w-64 h-64 mx-auto md:w-128 md:h-128">
      <img
        src="/landing-mask.png"
        alt="Anonymous mask"
        class="w-full h-full object-contain drop-shadow-2xl"
      />
    </div>

    <Button
      size="lg"
      variant="secondary"
      class="w-64 h-16 text-2xl font-bold rounded-2xl hover:scale-105 transition-transform font-clash border-2 border-black mt-6"
      href="/app"
    >
      Play
    </Button>
  </div>
</div>

<style>
  .wrapper {
    background: linear-gradient(180deg, rgb(44, 44, 58) 0%, rgb(217, 119, 6) 100%);
  }

  .title {
    text-shadow: -2px -2px 0 black,  
     2px -2px 0 black,
    -2px  2px 0 black,
     2px  2px 0 black;
  }

  .subtitle{ 
    text-shadow: -2px -2px 0 black,  
     2px -2px 0 black,
    -2px  2px 0 black,
     2px  2px 0 black;
  }

  :global(body) {
    background: rgb(44, 44, 58);
  }

  :global(.font-clash) {
    font-family: 'Clash Display', sans-serif;
  }
</style>