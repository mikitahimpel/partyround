<script lang="ts">
  import { Kbd, type ShortcutKey } from "@partyround/ui/kbd";

  type Props = {
    keys: ReadonlyArray<ShortcutKey>;
    label: string;
  };

  let { keys, label }: Props = $props();
</script>

<span class="hint">{label}<Kbd {keys} /></span>

<style>
  .hint {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1_5);
  }
</style>
