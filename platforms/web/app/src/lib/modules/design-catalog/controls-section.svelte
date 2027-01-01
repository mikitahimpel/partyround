<script lang="ts">
  import Plus from "@lucide/svelte/icons/plus";
  import Settings from "@lucide/svelte/icons/settings-2";
  import { Badge, LiveBadge, StatusBadge } from "@partyround/ui/badge";
  import { Button, type ButtonVariant } from "@partyround/ui/button";
  import { Composer } from "@partyround/ui/composer";
  import { Input } from "@partyround/ui/input";
  import { Kbd } from "@partyround/ui/kbd";
  import { Label } from "@partyround/ui/label";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import CatalogSection from "./catalog-section.svelte";
  import Specimen from "./specimen.svelte";

  const variants: ReadonlyArray<ButtonVariant> = [
    "default",
    "accent",
    "secondary",
    "outline",
    "ghost",
    "destructive",
    "link",
  ];
  const modes = [
    { value: "who-am-i", label: "Who Am I" },
    { value: "quiz", label: "Quiz" },
    { value: "board", label: "Board", disabled: true },
  ];
  const teams = [
    { value: "ffa", label: "Solo" },
    { value: "teams", label: "Teams" },
  ];

  let mode = $state("who-am-i");
  let teamMode = $state("ffa");
  // A long hint and a message of several lines: the field keeps the hint on one line and grows
  // with the text, five lines at most.
  let message = $state(
    "Make the third round harder, add a topic about space travel, keep the tone playful " +
      "and friendly, and swap the last question for one about the Moon landing.",
  );
</script>

<CatalogSection title="Controls" description="Press feedback on every control; focus rings in the accent.">
  <Specimen label="Button variants">
    {#each variants as variant (variant)}
      <Button {variant}>{variant}</Button>
    {/each}
  </Specimen>
  <Specimen label="Button sizes">
    <Button size="sm">Small</Button>
    <Button>Default</Button>
    <Button size="lg"><Plus />Create room</Button>
    <Button size="icon" variant="secondary" aria-label="Settings"><Settings /></Button>
    <Button size="icon-sm" variant="ghost" aria-label="Settings"><Settings /></Button>
    <Button disabled>Disabled</Button>
  </Specimen>
  <Specimen label="Input">
    <div class="field">
      <Label for="catalog-name">Room name</Label>
      <Input id="catalog-name" placeholder="Friday night" />
    </div>
    <div class="field">
      <Label for="catalog-code">Room code</Label>
      <Input id="catalog-code" value="ABC12" aria-invalid="true" />
    </div>
  </Specimen>
  <Specimen label="Composer">
    <Composer
      placeholder="Ask for changes, add a topic, set a vibe, or anything else you need"
      sendLabel="Send"
      onSend={() => {}}
    />
    <Composer placeholder="What should change?" sendLabel="Send" bind:value={message} onSend={() => {}} />
  </Specimen>
  <Specimen label="Segmented control">
    <SegmentedControl label="Game" options={modes} bind:value={mode} />
    <SegmentedControl label="Teams" size="sm" options={teams} bind:value={teamMode} />
  </Specimen>
  <Specimen label="Badge">
    <Badge>Lobby</Badge>
    <Badge variant="accent">Your turn</Badge>
    <Badge variant="success">Correct</Badge>
    <Badge variant="warning">0:05</Badge>
    <Badge variant="danger">Offline</Badge>
    <Badge variant="outline">8 seats</Badge>
  </Specimen>
  <Specimen label="Status badge">
    <LiveBadge>Live</LiveBadge>
    <StatusBadge>Syncing</StatusBadge>
    <StatusBadge variant="warning">Reconnecting</StatusBadge>
    <StatusBadge variant="danger">Offline</StatusBadge>
  </Specimen>
  <Specimen label="Kbd">
    <Kbd keys={["mod", "k"]} />
    <Kbd keys={["shift", "enter"]} />
    <Kbd keys={["escape"]} />
  </Specimen>
</CatalogSection>

<style>
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--space-1_5);
    width: min(100%, 16rem);
  }
</style>
