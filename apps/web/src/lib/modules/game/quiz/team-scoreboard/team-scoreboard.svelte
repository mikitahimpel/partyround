<script lang="ts">
  import * as Card from "$lib/ui/components/card";

  interface TeamScore {
    teamId: string;
    teamName: string;
    score: number;
    members: ReadonlyArray<{ name: string; score: number }>;
  }

  type Props = {
    teams: ReadonlyArray<TeamScore>;
    title?: string;
  };
  let { teams, title = "Team Scoreboard" }: Props = $props();

  const sorted = $derived([...teams].sort((a, b) => b.score - a.score));
</script>

<Card.Root class="scoreboard-card mx-auto max-w-md">
  <Card.Header>
    <Card.Title>{title}</Card.Title>
  </Card.Header>
  <Card.Content>
    <div class="space-y-4">
      {#each sorted as team, i}
        <div class="rounded-lg border border-neutral-950/10 bg-white/45 p-3 {i === 0 ? 'bg-yellow-500/10' : ''}">
          <div class="mb-2 flex items-center justify-between">
            <div class="flex items-center gap-3">
              <span class="w-6 text-lg font-bold text-neutral-400">{i + 1}</span>
              <span class="font-semibold text-neutral-950">{team.teamName}</span>
            </div>
            <span class="font-bold text-neutral-950">{team.score}</span>
          </div>
          <ul class="ml-9 space-y-1">
            {#each team.members as member}
              <li class="flex justify-between text-sm text-neutral-500">
                <span>{member.name}</span>
                <span>{member.score}</span>
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  </Card.Content>
</Card.Root>
