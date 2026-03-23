<script lang="ts">
  import * as Card from "$lib/ui/components/card";

  interface TeamScore {
    teamId: string;
    teamName: string;
    score: number;
    members: ReadonlyArray<{ name: string; score: number }>;
  }

  interface Props {
    teams: ReadonlyArray<TeamScore>;
    title?: string;
  }

  let { teams, title = "Team Scoreboard" }: Props = $props();

  const sorted = $derived([...teams].sort((a, b) => b.score - a.score));
</script>

<Card.Root class="max-w-md mx-auto">
  <Card.Header>
    <Card.Title>{title}</Card.Title>
  </Card.Header>
  <Card.Content>
    <div class="space-y-4">
      {#each sorted as team, i}
        <div class="rounded border border-white/10 p-3 {i === 0 ? 'bg-yellow-500/10' : ''}">
          <div class="flex justify-between items-center mb-2">
            <div class="flex items-center gap-3">
              <span class="text-lg font-bold text-white/40 w-6">{i + 1}</span>
              <span class="font-semibold text-white">{team.teamName}</span>
            </div>
            <span class="font-bold text-white">{team.score}</span>
          </div>
          <ul class="space-y-1 ml-9">
            {#each team.members as member}
              <li class="flex justify-between text-sm text-white/70">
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
