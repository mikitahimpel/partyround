<script lang="ts">
  import type { Atom, AtomRegistry } from "effect/reactivity";
  import { fromAtom } from "../from-atom.svelte";

  let { atom, registry }: { atom: Atom.Atom<number>; registry: AtomRegistry.AtomRegistry } =
    $props();

  const count = $derived(fromAtom(atom, registry));
</script>

<output>{count.current}</output>
