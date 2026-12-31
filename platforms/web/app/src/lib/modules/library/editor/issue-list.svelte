<script lang="ts">
  import { Alert } from "@partyround/ui/alert";
  import * as m from "$lib/paraglide/messages";
  import { describePath, type FieldIssue } from "../pack-issues";

  type Props = { issues: ReadonlyArray<FieldIssue> };

  let { issues }: Props = $props();
</script>

{#if issues.length > 0}
  <Alert variant="error">
    <strong>{m.library_issues_title()}</strong>
    <ul class="issues">
      {#each issues as issue, index (index)}
        <li>
          {#if describePath(issue.path) !== ""}<span class="issues__where">{describePath(issue.path)}</span>{/if}
          {issue.message}
        </li>
      {/each}
    </ul>
  </Alert>
{/if}

<style>
  .issues {
    display: grid;
    gap: var(--space-1);
    margin: var(--space-2) 0 0;
    padding-left: var(--space-4);
  }

  .issues__where {
    font-weight: var(--font-weight-medium);
  }

  .issues__where::after {
    content: ": ";
  }
</style>
