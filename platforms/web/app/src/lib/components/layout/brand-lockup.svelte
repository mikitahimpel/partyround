<script lang="ts">
  import { localeHref } from "$lib/core";
  type Props = {
    href?: string;
    class?: string;
    label?: string;
  };
  let { href = "/", class: className = "", label = "PartyRound" }: Props = $props();
</script>

<a href={localeHref(href)} class="brand-lockup {className}" aria-label={label}>
  <span class="brand-mark" aria-hidden="true"></span>
  <span class="brand-lockup__name" aria-hidden="true">{label}</span>
</a>

<style>
  .brand-lockup {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2_5);
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--text-title-3--letter-spacing);
    white-space: nowrap;
    text-decoration: none;
  }

  .brand-mark {
    display: inline-block;
    width: 1.75rem;
    height: 1.75rem;
    background: url("/images/brand-mark.svg") no-repeat center / contain;
  }
</style>
