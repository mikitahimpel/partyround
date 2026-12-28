<script lang="ts">
  import type { Component } from "svelte";
  import type { AtomRegistry } from "effect/reactivity";
  import { setAtomRegistry } from "@partyround/atom-svelte";

  type Props = {
    registry: AtomRegistry.AtomRegistry;
    component: Component<any>;
    innerProps?: Record<string, unknown>;
  };

  let { registry, component: Inner, innerProps = {} }: Props = $props();

  // svelte-ignore state_referenced_locally
  setAtomRegistry(registry);
</script>

<Inner {...innerProps} />
