<script lang="ts">
  import { Copy } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { toast } from "@partyround/ui/toast";
  import * as m from "$lib/paraglide/messages";
  import { copyText } from "./claude-connect";

  type Props = {
    value: string;
    /** Names the field for screen readers, e.g. "Server URL". */
    label: string;
  };

  let { value, label }: Props = $props();

  async function copy() {
    if (await copyText(value)) toast.success(m.claude_copied());
  }
</script>

<div class="copy-field">
  <code class="copy-field__value" aria-label={label}>{value}</code>
  <Button variant="secondary" size="sm" onclick={copy} aria-label="{m.claude_copy()}: {label}">
    <Copy aria-hidden="true" />
    {m.claude_copy()}
  </Button>
</div>

<style>
  .copy-field {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
    min-width: 0;
  }

  .copy-field__value {
    flex: 1 1 16rem;
    min-width: 0;
    padding: var(--space-2) var(--space-3);
    overflow-x: auto;
    font-family: var(--font-mono);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
    white-space: nowrap;
    background: var(--color-surface-sunken);
    border-radius: var(--control-radius);
    box-shadow: var(--field-well);
  }
</style>
