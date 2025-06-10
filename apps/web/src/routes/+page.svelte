<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
  } from "$lib/ui/components/card";
</script>

<div
  class="min-h-screen bg-gradient-to-br from-slate-100 via-slate-200 to-slate-300"
>
  <div class="container mx-auto px-4 py-16">
    <div
      class="flex flex-col items-center justify-center text-center space-y-8"
    >
      <div class="space-y-4">
        <h1
          class="text-4xl font-bold tracking-tighter text-foreground sm:text-5xl md:text-6xl"
        >
          Welcome to Who Am I
        </h1>
        <p
          class="mx-auto max-w-[700px] text-lg text-muted-foreground sm:text-xl"
        >
          Discover a new game that helps you learn more about yourself and your
          friends
        </p>
      </div>

      <div class="flex flex-col gap-4 sm:flex-row">
        <Button
          size="lg"
          variant="secondary"
          class="w-full sm:w-auto"
          href="/signup"
        >
          Start Playing
        </Button>
        <Button
          size="lg"
          variant="outline"
          class="w-full sm:w-auto"
          href="/about"
        >
          Learn More
        </Button>
      </div>

      <div
        class="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 w-full"
      >
        <Card>
          <CardHeader>
            <CardTitle>Engaging Gameplay</CardTitle>
            <CardDescription>
              Immerse yourself in a world of interesting questions and
              discoveries
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Play with Friends</CardTitle>
            <CardDescription>
              Create rooms and invite friends to join the fun
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Learn New Things</CardTitle>
            <CardDescription>
              Discover new aspects of your personality
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  </div>
</div>
