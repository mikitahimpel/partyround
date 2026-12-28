<script lang="ts">
  import type { Atom, AtomRegistry } from "effect/reactivity";
  import { untrack } from "svelte";
  import { useAtomAction } from "../use-atom-action.svelte";

  let {
    action,
    registry,
    onSettled,
  }: {
    action: Atom.AtomResultFn<number, number, string>;
    registry: AtomRegistry.AtomRegistry;
    onSettled: (outcome: string) => void;
  } = $props();

  const run = untrack(() => useAtomAction(action, registry));

  async function start() {
    const exit = await run.trigger(2);
    onSettled(exit._tag);
  }
</script>

<button onclick={start} disabled={run.isRunning}>{run.isRunning ? "running" : "idle"}</button>
