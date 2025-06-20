<script>
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
</script>

<form class="flex flex-col items-center justify-between h-dvh py-8 px-8">
  <div class="flex flex-col items-center">
    <h1
      class="text-5xl font-bold text-white filter drop-shadow-lg md:text-6xl font-clash title-shadow mb-16"
    >
      Create game
    </h1>
    <img class="w-64 h-64" src="/images/game-room.png" alt="Create game" />
    <div class="mt-8">
      <Label
        class="font-medium text-xl font-clash md:w-128 text-white filter filter drop-shadow-lg font-bold ml-3  title-shadow"
        >Game name</Label
      >
      <Input
        class="w-full h-16 text-2xl font-bold rounded-2xl hover:scale-105 active:scale-95 outline-none transition-transform font-clash border-2 border-black"
      />
    </div>
  </div>
  <Button
    size="lg"
    variant="secondary"
    class="w-full h-16 text-2xl font-bold rounded-2xl hover:scale-105 active:scale-95 transition-transform font-clash border-2 border-black mt-6"
    type="submit"
  >
    Create
  </Button>
</form>
