<script lang="ts">
  import { untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { Exit, Result } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import {
    createNightAtom,
    deleteNightAtom,
    NIGHTS_KEY,
    packsAtom,
    ROOMS_KEY,
    startNightAtom,
    updateNightAtom,
  } from "@partyround/client-session";
  import type { GameNight } from "@partyround/protocol-library";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import type { FieldIssue } from "../pack-draft";
  import NightBuilder from "./night-builder.svelte";
  import { checkNight, emptyNight, formOf, type NightForm } from "./night-draft";

  type Props = { night?: GameNight };

  let { night }: Props = $props();

  let form = $state<NightForm>(untrack(() => (night ? formOf(night) : emptyNight())));
  let issues = $state<ReadonlyArray<FieldIssue>>([]);

  const packs = fromAtom(packsAtom(undefined));
  const packList = $derived(AsyncResult.isSuccess(packs.current) ? packs.current.value : []);

  const createNight = useAtomAction(createNightAtom);
  const updateNight = useAtomAction(updateNightAtom);
  const deleteNight = useAtomAction(deleteNightAtom);
  const startNight = useAtomAction(startNightAtom);

  const reactivityKeys = [NIGHTS_KEY];

  function failWith(cause: Parameters<typeof causeMessage>[0]) {
    toast.error(causeMessage(cause, m.library_request_failed()));
  }

  // Saves the form and answers the stored night, or nothing when the form or the server refused.
  async function persist(): Promise<GameNight | undefined> {
    const checked = checkNight($state.snapshot(form) as NightForm);
    if (Result.isFailure(checked)) {
      issues = checked.failure;
      return undefined;
    }
    issues = [];
    const exit = night
      ? await updateNight.trigger({ params: { id: night.id }, payload: checked.success, reactivityKeys })
      : await createNight.trigger({ payload: checked.success, reactivityKeys });
    if (Exit.isFailure(exit)) {
      failWith(exit.cause);
      return undefined;
    }
    return exit.value;
  }

  async function save() {
    const stored = await persist();
    if (stored === undefined) return;
    toast.success(m.library_saved());
    if (!night) await goto(`/app/nights/${stored.id}`, { replaceState: true });
  }

  async function start() {
    const stored = await persist();
    if (stored === undefined) return;
    const exit = await startNight.trigger({
      params: { id: stored.id },
      reactivityKeys: [ROOMS_KEY],
    });
    if (Exit.isFailure(exit)) return failWith(exit.cause);
    await goto(`/app/room/${exit.value.code}`);
  }

  async function remove() {
    if (!night || !window.confirm(m.nights_delete_confirm({ title: night.title }))) return;
    const exit = await deleteNight.trigger({ params: { id: night.id }, reactivityKeys });
    if (Exit.isFailure(exit)) return failWith(exit.cause);
    await goto("/app/nights", { replaceState: true });
  }
</script>

<NightBuilder
  bind:form
  packs={packList}
  {issues}
  saving={createNight.isRunning || updateNight.isRunning}
  starting={startNight.isRunning}
  canStart={form.rounds.length > 0}
  onSave={save}
  onStart={start}
  onDelete={night ? remove : undefined}
/>
