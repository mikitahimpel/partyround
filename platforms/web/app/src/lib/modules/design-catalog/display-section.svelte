<script lang="ts">
  import { Alert, LoadingState } from "@partyround/ui/alert";
  import { Avatar, AvatarFallback, PlayerAvatar } from "@partyround/ui/avatar";
  import { Badge } from "@partyround/ui/badge";
  import { Button } from "@partyround/ui/button";
  import * as Card from "@partyround/ui/card";
  import { Skeleton } from "@partyround/ui/skeleton";
  import CatalogSection from "./catalog-section.svelte";
  import Specimen from "./specimen.svelte";

  const players = ["Mara Lind", "Theo", "Ines Okafor", "Kai", "Noor Haddad", "Sam Ortiz"];
</script>

<CatalogSection title="Display" description="Layered surfaces with hairline borders and a lit top edge.">
  <Specimen label="Player avatar">
    {#each players as player (player)}
      <PlayerAvatar name={player} />
    {/each}
    <PlayerAvatar name="Mara Lind" size="sm" />
    <PlayerAvatar name="Mara Lind" size="lg" />
    <Avatar><AvatarFallback>PR</AvatarFallback></Avatar>
  </Specimen>
  <Specimen label="Card">
    <Card.Root class="catalog-card">
      <Card.Header>
        <Card.Title>Friday night</Card.Title>
        <Card.Description>Who Am I · 6 of 8 seats</Card.Description>
        <Card.Action><Badge variant="accent">Live</Badge></Card.Action>
      </Card.Header>
      <Card.Content>
        <div class="row">
          {#each players.slice(0, 4) as player (player)}
            <PlayerAvatar name={player} size="sm" />
          {/each}
        </div>
      </Card.Content>
      <Card.Footer>
        <Button size="sm" variant="secondary">Copy invite</Button>
      </Card.Footer>
    </Card.Root>
  </Specimen>
  <Specimen label="Skeleton">
    <div class="skeleton-row">
      <Skeleton width="var(--space-8)" height="var(--space-8)" radius="var(--radius-full)" />
      <div class="skeleton-lines">
        <Skeleton width="60%" />
        <Skeleton width="35%" height="var(--space-3)" />
      </div>
    </div>
  </Specimen>
  <Specimen label="Alert">
    <div class="stack">
      <Alert>Waiting for the host to start the round.</Alert>
      <Alert variant="error">This room is full.</Alert>
      <LoadingState>Joining room…</LoadingState>
    </div>
  </Specimen>
</CatalogSection>

<style>
  :global(.catalog-card) {
    width: min(100%, 22rem);
  }
  .row {
    display: flex;
    gap: var(--space-1);
  }
  .skeleton-row {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    width: min(100%, 20rem);
  }
  .skeleton-lines,
  .stack {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--space-2);
  }
  .stack {
    max-width: 24rem;
  }
</style>
