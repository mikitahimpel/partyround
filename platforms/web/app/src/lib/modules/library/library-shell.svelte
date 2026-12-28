<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = { narrow?: boolean; children: Snippet };

  let { narrow = false, children }: Props = $props();
</script>

<div class={["library-shell", narrow && "library-shell--narrow"]}>{@render children()}</div>

<style>
  .library-shell {
    display: grid;
    gap: var(--space-6);
    width: min(100%, calc(var(--app-shell-max-width, 72rem) + 2 * var(--app-shell-gutter, 1rem)));
    margin-inline: auto;
    padding: var(--space-6) var(--app-shell-gutter, 1rem) var(--space-16);
  }

  .library-shell--narrow {
    width: min(100%, calc(48rem + 2 * var(--app-shell-gutter, 1rem)));
  }

  @media (min-width: 960px) {
    .library-shell {
      padding-top: var(--space-10);
    }
  }
</style>
