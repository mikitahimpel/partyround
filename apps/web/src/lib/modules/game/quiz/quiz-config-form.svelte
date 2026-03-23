<script lang="ts">
  import { createMutation } from "@tanstack/svelte-query";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import * as Card from "$lib/ui/components/card";
  import { getApiClient } from "$lib/core";
  import type { QuizConfig, QuizQuestion } from "@party-games/schema";

  interface Props {
    roomCode: string;
    onGenerated?: (questions: ReadonlyArray<QuizQuestion>) => void;
  }

  let { roomCode, onGenerated }: Props = $props();

  const apiClient = getApiClient();

  const categories = [
    "geography",
    "history",
    "science",
    "nature",
    "sports",
    "entertainment",
    "art",
    "literature",
    "music",
    "technology",
    "economy",
    "politics",
    "persons",
    "food",
    "languages",
    "general",
  ] as const;

  const difficulties = ["easy", "medium", "hard", "mixed"] as const;

  let primaryTheme = $state("");
  let category = $state<(typeof categories)[number]>("general");
  let difficulty = $state<(typeof difficulties)[number]>("medium");
  let questionCount = $state(10);

  const mutation = createMutation(() => ({
    mutationFn: async (config: QuizConfig) => {
      return apiClient.post<{ questions: ReadonlyArray<QuizQuestion> }>(
        `/rooms/${roomCode}/generate-quiz`,
        { config },
      );
    },
    onSuccess: (data) => {
      onGenerated?.(data.questions);
    },
  }));

  function handleSubmit() {
    if (!primaryTheme.trim()) return;
    mutation.mutate({
      primaryTheme: primaryTheme.trim(),
      category,
      difficulty,
      teamMode: "ffa",
      questionCount,
    });
  }
</script>

<Card.Root class="max-w-md mx-auto">
  <Card.Header>
    <Card.Title>Quiz Setup</Card.Title>
    <Card.Description>Configure your quiz round</Card.Description>
  </Card.Header>
  <Card.Content>
    <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="space-y-4">
      <div class="space-y-2">
        <Label for="primaryTheme">Theme</Label>
        <Input
          id="primaryTheme"
          bind:value={primaryTheme}
          placeholder="e.g. Space exploration, World War II"
          required
        />
      </div>

      <div class="space-y-2">
        <Label for="category">Category</Label>
        <select
          id="category"
          bind:value={category}
          class="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm text-white shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {#each categories as cat}
            <option value={cat} class="bg-zinc-900">{cat}</option>
          {/each}
        </select>
      </div>

      <div class="space-y-2">
        <Label for="difficulty">Difficulty</Label>
        <select
          id="difficulty"
          bind:value={difficulty}
          class="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm text-white shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {#each difficulties as diff}
            <option value={diff} class="bg-zinc-900">{diff}</option>
          {/each}
        </select>
      </div>

      <div class="space-y-2">
        <Label for="questionCount">Number of Questions</Label>
        <Input
          id="questionCount"
          type="number"
          bind:value={questionCount}
          min={3}
          max={30}
        />
      </div>

      {#if mutation.isError}
        <p class="text-sm text-red-500">Failed to generate quiz. Please try again.</p>
      {/if}

      <Button type="submit" disabled={mutation.isPending || !primaryTheme.trim()} class="w-full">
        {mutation.isPending ? "Generating..." : "Generate Quiz"}
      </Button>
    </form>
  </Card.Content>
</Card.Root>
