<script lang="ts">
  import DoorOpen from "@lucide/svelte/icons/door-open";
  import KeyRound from "@lucide/svelte/icons/key-round";
  import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
  import { Badge } from "@partyround/ui/badge";
  import { ActionBar } from "@partyround/ui/action-bar";
  import { Button } from "@partyround/ui/button";
  import { EmptyState } from "@partyround/ui/empty-state";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { Row, RowList } from "@partyround/ui/row";
  import { Section } from "@partyround/ui/section";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import { Skeleton } from "@partyround/ui/skeleton";
  import { StateFrame, type FrameStatus } from "@partyround/ui/state-frame";
  import { Textarea } from "@partyround/ui/textarea";
  import { Mark } from "$lib/components/mark";
  import CatalogSection from "./catalog-section.svelte";
  import Specimen from "./specimen.svelte";

  const STATUSES = [
    { value: "loading", label: "Loading" },
    { value: "empty", label: "Empty" },
    { value: "error", label: "Error" },
    { value: "ready", label: "Filled" },
  ];
  const ROWS = 3;
  const languages = [
    { value: "en", label: "English" },
    { value: "ru", label: "Русский" },
  ];

  let status = $state<string>("loading");
  let title = $state("");
</script>

<CatalogSection
  title="Patterns"
  description="Shared layouts: a field's label, control and help; a card's rhythm; one footprint for every state of a block; the page's action bar."
>
  <Specimen label="Field">
    <div class="column">
      <Field id="catalog-pack-title" label="Title" help="Players see this on the big screen.">
        {#snippet children(attributes)}
          <Input {...attributes} bind:value={title} placeholder="Friday trivia" />
        {/snippet}
      </Field>
      <Field id="catalog-words" label="Candidates" error="Add at least 6 words.">
        {#snippet trailing()}2 of 6{/snippet}
        {#snippet children(attributes)}
          <Textarea {...attributes} rows={3} value={"apple\npear"} />
        {/snippet}
      </Field>
      <Field id="catalog-language" label="Language" kind="group">
        {#snippet children()}
          <SegmentedControl label="Language" options={languages} width="fill" />
        {/snippet}
      </Field>
    </div>
  </Specimen>

  <Specimen label="Section">
    <div class="column">
      <Section title="New Board pack" description="Fields start at the card's padding edge.">
        {#snippet media()}<Mark name="board" size="var(--space-8)" />{/snippet}
        <Field id="catalog-section-title" label="Title">
          {#snippet children(attributes)}<Input {...attributes} />{/snippet}
        </Field>
      </Section>
      <Section variant="dashed" title="Generate with AI" level={3}>
        <div class="pair">
          <Input aria-label="Topic" placeholder="Space, the 90s, film quotes" />
          <Button variant="secondary">Generate</Button>
        </div>
      </Section>
    </div>
  </Specimen>

  <Specimen label="Rows">
    <div class="column">
      <Section title="Sign-in methods" description="Rows line up with the header's title.">
        {#snippet media()}<KeyRound aria-hidden="true" />{/snippet}
        <RowList>
          <Row title="Email and password" indented>
            {#snippet trailing()}
              <Badge variant="success">Linked</Badge>
              <Button variant="secondary" size="sm">Unlink</Button>
            {/snippet}
          </Row>
          <Row title="Google" detail="Not linked yet" indented>
            {#snippet trailing()}<Button size="sm">Link Google</Button>{/snippet}
          </Row>
        </RowList>
      </Section>
      <Section title="Your saved rooms">
        <RowList>
          <Row title="Friday night" detail="FRI42K · Who Am I · 8 seats" href="#rows">
            {#snippet leading()}<Mark name="who-am-i" size="var(--space-10)" />{/snippet}
          </Row>
          <Row title="Office trivia" detail="QZ7M2P · Quiz · 12 seats" href="#rows">
            {#snippet leading()}<Mark name="quiz" size="var(--space-10)" />{/snippet}
          </Row>
          <Row title="Birthday quiz" detail="OLD3XZ · Quiz · ended" href="#rows" muted>
            {#snippet leading()}<Mark name="quiz" size="var(--space-10)" muted />{/snippet}
          </Row>
        </RowList>
      </Section>
    </div>
  </Specimen>

  <Specimen label="State footprint">
    <div class="column">
      <SegmentedControl label="State" options={STATUSES} bind:value={status} width="fill" />
      <Section title="Your saved rooms" body="list">
        <StateFrame
          status={status as FrameStatus}
         
          loadingLabel="Loading rooms"
        >
          {#snippet loading()}
            <div class="rows">
              {#each { length: ROWS }, index (index)}
                <div class="row">
                  <Skeleton width="var(--space-10)" height="var(--space-10)" radius="var(--control-radius)" />
                  <Skeleton width="50%" />
                </div>
              {/each}
            </div>
          {/snippet}
          {#snippet empty()}
            <EmptyState
              title="No rooms yet"
              description="Open the first lobby and invite friends in."
            >
              {#snippet media()}<DoorOpen />{/snippet}
              {#snippet action()}<Button variant="secondary">Create room</Button>{/snippet}
            </EmptyState>
          {/snippet}
          {#snippet error()}
            <EmptyState tone="danger" title="Rooms did not load" description="Check the connection.">
              {#snippet media()}<TriangleAlert />{/snippet}
              {#snippet action()}<Button variant="secondary">Try again</Button>{/snippet}
            </EmptyState>
          {/snippet}
          <div class="rows">
            {#each ["Friday night", "Office trivia", "Board game club"] as name (name)}
              <div class="row"><Mark name="quiz" size="var(--space-10)" />{name}</div>
            {/each}
          </div>
        </StateFrame>
      </Section>
    </div>
  </Specimen>

  <Specimen label="Empty row">
    <div class="column">
      <Section title="Load a pack" level={3}>
        <EmptyState
          layout="row"
          title="No Board packs yet"
          description="Make a deck, then load it here."
        >
          {#snippet media()}<Mark name="board" size="var(--space-10)" />{/snippet}
          {#snippet action()}<Button variant="secondary" size="sm" href="#">Create a pack</Button>{/snippet}
        </EmptyState>
      </Section>
    </div>
  </Specimen>

  <Specimen label="Action bar">
    <div class="column">
      <ActionBar label="Pack actions">
        {#snippet secondary()}
          <Button variant="outline" size="sm">Import JSON</Button>
          <Button variant="outline" size="sm">Export JSON</Button>
        {/snippet}
        <Button>Create pack</Button>
      </ActionBar>
    </div>
  </Specimen>
</CatalogSection>

<style>
  .column {
    display: grid;
    gap: var(--space-4);
    width: min(100%, 32rem);
  }
  .pair {
    display: flex;
    gap: var(--space-2);
  }
  .rows {
    display: grid;
    align-content: start;
  }
  .row {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    min-height: var(--row-height);
    padding-inline: var(--card-padding);
    border-top: 1px solid var(--color-border);
  }
</style>
