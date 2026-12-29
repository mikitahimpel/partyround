<script lang="ts">
  import { ArrowDown, ArrowUp, Plus, X } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import { Select } from "@partyround/ui/select";
  import { Textarea } from "@partyround/ui/textarea";
  import type { Pack } from "@partyround/protocol-library";
  import { GameModeId } from "@partyround/schema";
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

<form class="builder" onsubmit={submit}>
  <section class="builder__card builder__meta">
    <div class="builder__field">
      <Label for="night-title">{m.nights_title_label()}</Label>
      <Input id="night-title" bind:value={form.title} placeholder={m.nights_title_placeholder()} />
    </div>
    <div class="builder__field">
      <Label for="night-when">{m.nights_when_label()}</Label>
      <Input id="night-when" type="datetime-local" bind:value={form.scheduledFor} />
    </div>
    <div class="builder__field builder__field--wide">
      <Label for="night-notes">{m.nights_notes_label()}</Label>
      <Textarea id="night-notes" rows={2} bind:value={form.notes} />
    </div>
  </section>

  <section class="builder__rounds">
    <h2 class="builder__heading">{m.nights_games_heading()}</h2>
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
                variant="outline"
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
              <label class="round__topic-grid">
                <input type="checkbox" bind:checked={round.topicGrid} />
                <span>{m.nights_topic_grid_label()}</span>
              </label>
            {/if}
            {#if round.gameId === "signal"}
              <label class="round__cycles">
                <span>{m.nights_cycles_label()}</span>
                <Select size="sm" bind:value={round.cycles}>
                  <option value={undefined}>{m.nights_cycles_default()}</option>
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                  <option value={3}>3</option>
                </Select>
              </label>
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
        {#each GameModeId.literals as gameId (gameId)}
          <Button variant="outline" size="sm" onclick={() => addGame(gameId)}>
            <Plus aria-hidden="true" />
            {gameLabel(gameId)}
          </Button>
        {/each}
      </div>
    {/if}
  </section>

  <IssueList {issues} />

  <footer class="builder__actions">
    <div>
      {#if onDelete}
        <Button variant="ghost" size="sm" class="builder__delete" onclick={onDelete}>
          {m.library_delete()}
        </Button>
      {/if}
    </div>
    <div class="builder__primary">
      <Button type="submit" variant="secondary" disabled={saving}>
        {saving ? m.library_saving() : m.library_save()}
      </Button>
      <Button disabled={!canStart || starting} onclick={onStart}>
        {starting ? m.nights_starting() : m.nights_start()}
      </Button>
    </div>
  </footer>
</form>

<style>
  .builder {
    display: grid;
    gap: var(--space-4);
  }

  .builder__card {
    padding: var(--card-padding);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
  }

  .builder__meta {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
    gap: var(--space-4);
  }

  .builder__field {
    display: grid;
    gap: var(--space-2);
  }

  .builder__field--wide {
    grid-column: 1 / -1;
  }

  .builder__rounds {
    display: grid;
    gap: var(--space-3);
  }

  .builder__heading {
    margin: 0;
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
  }

  .builder__empty {
    margin: 0;
    color: var(--color-foreground-muted);
  }

  .rounds {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .round {
    display: grid;
    grid-template-columns: var(--space-5) auto minmax(0, 1fr) auto;
    gap: var(--space-3);
    align-items: center;
    padding: var(--space-3);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
  }

  .round__number {
    color: var(--color-foreground-muted);
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  .round__body {
    display: grid;
    gap: var(--space-2);
    min-width: 0;
  }

  .round__game {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
  }

  .round__body :global(.round__create) {
    justify-self: start;
  }

  .round__topic-grid {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--control-height-sm);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    cursor: pointer;
  }

  .round__topic-grid input {
    width: 1.125rem;
    height: 1.125rem;
    margin: 0;
    accent-color: var(--color-accent);
  }

  .round__cycles {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }


  .round__tools {
    display: flex;
  }

  @media (max-width: 639px) {
    .round {
      grid-template-columns: auto minmax(0, 1fr);
    }

    .round__number {
      display: none;
    }

    .round__tools {
      grid-column: 1 / -1;
      justify-content: flex-end;
    }
  }

  .builder__add {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .builder__actions {
    position: sticky;
    bottom: 0;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3) 0;
    background: var(--color-background);
    border-top: 1px solid var(--color-border);
  }

  .builder__primary {
    display: flex;
    gap: var(--space-2);
  }

  .builder :global(.builder__delete) {
    color: var(--color-destructive);
  }
</style>
