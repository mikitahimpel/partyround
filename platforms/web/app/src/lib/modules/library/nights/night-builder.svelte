<script lang="ts">
  import { ArrowDown, ArrowUp, Plus, Trash2, X } from "@lucide/svelte";
  import { ActionBar } from "@partyround/ui/action-bar";
  import { Button } from "@partyround/ui/button";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { Section } from "@partyround/ui/section";
  import { Select } from "@partyround/ui/select";
  import { Switch } from "@partyround/ui/switch";
  import { Textarea } from "@partyround/ui/textarea";
  import type { Pack } from "@partyround/protocol-library";
  import type { GameModeId } from "@partyround/schema";
  import { gameCatalog } from "$lib/modules/game-catalog";
  import * as m from "$lib/paraglide/messages";
  import GameProp from "../game-prop.svelte";
  import { gameLabel } from "../game-art";
  import IssueList from "../editor/issue-list.svelte";
  import type { FieldIssue } from "../pack-draft";
  import { MAX_NIGHT_GAMES, moveRound, packsFor, type NightForm } from "./night-draft";

  type Props = {
    form: NightForm;
    packs: ReadonlyArray<Pack>;
    issues: ReadonlyArray<FieldIssue>;
    saving: boolean;
    starting: boolean;
    canStart: boolean;
    onSave: () => void;
    onStart: () => void;
    onDelete?: () => void;
  };

  let {
    form = $bindable(),
    packs,
    issues,
    saving,
    starting,
    canStart,
    onSave,
    onStart,
    onDelete,
  }: Props = $props();

  function addGame(gameId: GameModeId) {
    const key = Math.max(-1, ...form.rounds.map((round) => round.key)) + 1;
    const first = packsFor(packs, gameId)[0];
    form.rounds.push({ key, gameId, packId: first?.id ?? "" });
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    onSave();
  }
</script>

<!-- A night's plan: its details on one card, its games on another as rows, and the bar along the
     bottom with Start as the main step, Save quieter beside it, and Delete apart on the left. -->
<form class="builder" id="night-builder" onsubmit={submit}>
  <Section title={m.nights_details_heading()}>
    <div class="builder__meta">
      <Field id="night-title" label={m.nights_title_label()}>
        {#snippet children(attributes)}
          <Input {...attributes} bind:value={form.title} placeholder={m.nights_title_placeholder()} />
        {/snippet}
      </Field>
      <Field id="night-when" label={m.nights_when_label()}>
        {#snippet children(attributes)}
          <Input {...attributes} type="datetime-local" bind:value={form.scheduledFor} />
        {/snippet}
      </Field>
      <div class="builder__wide">
        <Field id="night-notes" label={m.nights_notes_label()}>
          {#snippet children(attributes)}
            <Textarea {...attributes} rows={2} bind:value={form.notes} />
          {/snippet}
        </Field>
      </div>
    </div>
  </Section>

  <Section title={m.nights_games_heading()}>
    {#if form.rounds.length === 0}
      <p class="builder__empty">{m.nights_games_empty()}</p>
    {/if}
    <ol class="rounds">
      {#each form.rounds as round, index (round.key)}
        <li class="round">
          <span class="round__number">{index + 1}</span>
          <GameProp gameId={round.gameId} size="sm" />
          <div class="round__body">
            <span class="round__game">{gameLabel(round.gameId)}</span>
            {#if packsFor(packs, round.gameId).length === 0}
              <Button
                variant="secondary"
                size="sm"
                href="/app/library/new?game={round.gameId}"
                class="round__create"
              >
                <Plus aria-hidden="true" />
                {m.nights_create_pack({ game: gameLabel(round.gameId) })}
              </Button>
            {:else}
              <Select aria-label={m.nights_pack_label()} bind:value={round.packId}>
                <option value="" disabled>{m.nights_pack_placeholder()}</option>
                {#each packsFor(packs, round.gameId) as pack (pack.id)}
                  <option value={pack.id}>{pack.title}</option>
                {/each}
              </Select>
            {/if}
            {#if round.gameId === "quiz"}
              <Switch bind:checked={round.topicGrid} label={m.nights_topic_grid_label()} />
            {/if}
          </div>
          <div class="round__tools">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={m.nights_move_up()}
              disabled={index === 0}
              onclick={() => (form.rounds = moveRound(form.rounds, index, -1))}
            >
              <ArrowUp aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={m.nights_move_down()}
              disabled={index === form.rounds.length - 1}
              onclick={() => (form.rounds = moveRound(form.rounds, index, 1))}
            >
              <ArrowDown aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={m.library_remove()}
              onclick={() => form.rounds.splice(index, 1)}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
        </li>
      {/each}
    </ol>
    {#if form.rounds.length < MAX_NIGHT_GAMES}
      <div class="builder__add">
        {#each gameCatalog as game (game.id)}
          <Button variant="secondary" onclick={() => addGame(game.id)}>
            <Plus aria-hidden="true" />
            {game.name()}
          </Button>
        {/each}
      </div>
    {/if}
  </Section>

  <IssueList {issues} />

  <ActionBar label={m.library_actions_label()}>
    {#snippet secondary()}
      {#if onDelete}
        <Button variant="quiet-danger" onclick={onDelete}>
          <Trash2 aria-hidden="true" />
          {m.library_delete()}
        </Button>
      {/if}
    {/snippet}
    <Button type="submit" variant="secondary" disabled={saving}>
      {saving ? m.library_saving() : m.library_save()}
    </Button>
    <Button disabled={!canStart || starting} onclick={onStart}>
      {starting ? m.nights_starting() : m.nights_start()}
    </Button>
  </ActionBar>
</form>

<style>
  .builder {
    display: grid;
    align-items: start;
    gap: var(--page-gap);
  }

  /* A wide screen puts the night's details beside its games; the issues and the bar run under
     both. */
  @media (min-width: 1024px) {
    .builder {
      grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    }

    /* On a wide screen the bar's slot takes no box, so the bar itself is the grid's item. */
    .builder > :global(:not(.section)),
    .builder :global([data-slot="action-bar"]) {
      grid-column: 1 / -1;
    }
  }

  .builder__meta {
    display: grid;
    gap: var(--form-gap);
  }

  @media (min-width: 640px) {
    .builder__meta {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      column-gap: var(--space-4);
    }

    .builder__wide {
      grid-column: 1 / -1;
    }
  }

  .builder__empty {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }

  /* Each game is a row of the card: no plate of its own, told apart by its number and rhythm. */
  .rounds {
    display: grid;
    gap: var(--space-5);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .round {
    display: grid;
    grid-template-columns: auto auto minmax(0, 1fr) auto;
    align-items: start;
    gap: var(--space-3);
  }

  .round__number {
    min-width: var(--space-5);
    color: var(--color-foreground-muted);
    font-weight: var(--font-weight-semibold);
    line-height: var(--space-10);
    font-variant-numeric: tabular-nums;
  }

  .round__body {
    display: grid;
    gap: var(--space-2);
    min-width: 0;
  }

  .round__game {
    font-weight: var(--font-weight-semibold);
    line-height: var(--space-10);
  }

  .round__body :global(.round__create) {
    justify-self: start;
  }

  .round__tools {
    display: flex;
    gap: var(--space-1);
  }

  @media (max-width: 639px) {
    .round {
      grid-template-columns: auto minmax(0, 1fr) auto;
    }

    .round__number {
      display: none;
    }

    .round__tools {
      grid-column: 2 / -1;
    }
  }

  .builder__add {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
</style>
