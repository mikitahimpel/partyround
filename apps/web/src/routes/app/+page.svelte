<script lang="ts">
  import { authClient } from "$lib/infra/auth";
  import {
    Avatar,
    AvatarImage,
    AvatarFallback,
  } from "$lib/ui/components/avatar";
  import { Button } from "$lib/ui/components/button";

  const session = authClient.useSession();
</script>

<div class="h-dvh py-8 px-8 flex flex-col items-center justify-between">
  <div class="flex flex-col items-center justify-center w-full">
    <h1
      class="text-5xl font-bold text-white filter drop-shadow-lg md:text-6xl font-clash title"
    >
      Who am I?
    </h1>
    <Avatar class="w-48 h-48 mt-20 mb-12" style="filter: drop-shadow(0px 10px 15px rgba(0,0,0,0.5));">
      <AvatarImage
        width={144}
        height={144}
        src="https://github.com/shadcn.png"
      />
      <AvatarFallback class="text-7xl font-clash">?</AvatarFallback>
    </Avatar>
    <h1
      class="text-2xl font-bold text-white filter drop-shadow-lg md:text-3xl font-clash title"
    >
      {$session.data?.user.name}
    </h1>
  </div>
  <Button
  size="lg"
  variant="secondary"
  class="w-full h-16 text-2xl font-bold rounded-2xl hover:scale-105 transition-transform font-clash border-2 border-black mt-6"
  href="/app"
>
  Create game
</Button>
</div>

<style>
  .title {
    text-shadow:
      -2px -2px 0 black,
      2px -2px 0 black,
      -2px 2px 0 black,
      2px 2px 0 black;
  }
</style>
