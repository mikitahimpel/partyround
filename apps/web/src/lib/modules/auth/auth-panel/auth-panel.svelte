<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    title: string;
    subtitle: string;
    children: Snippet;
    meta?: Snippet;
  };
  let { title, subtitle, children, meta }: Props = $props();
</script>

<section class="auth-panel">
  <header class="auth-panel__head">
    <h2 class="auth-panel__title">{title}</h2>
    <p class="auth-panel__copy">{subtitle}</p>
  </header>

  {@render children()}

  {#if meta}
    <div class="auth-panel__meta">{@render meta()}</div>
  {/if}
</section>

<style>
  .auth-panel {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    width: 100%;
    max-width: 26rem;
    padding: 0;
    background: transparent;
    border: 0;
    box-shadow: none;
    border-radius: 0;
  }

  .auth-panel__head {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    padding-bottom: 1.25rem;
    border-bottom: 1px solid rgba(0, 0, 0, 0.08);
  }

  .auth-panel__title {
    margin: 0;
    color: #08080a;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2rem, 3.5vw, 2.5rem);
    font-weight: 600;
    line-height: 1.05;
    letter-spacing: -0.015em;
  }

  .auth-panel__copy {
    margin: 0;
    color: rgba(16, 16, 20, 0.55);
    font-size: 0.98rem;
    line-height: 1.55;
  }

  .auth-panel__meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.6rem;
    margin-top: 0.5rem;
    color: rgba(16, 16, 20, 0.55);
    font-size: 0.875rem;
  }

  .auth-panel__meta :global(a) {
    color: #101014;
    font-weight: 600;
    text-underline-offset: 4px;
  }

  .auth-panel__meta :global(a:hover) {
    text-decoration: underline;
  }

  /* Styles for content rendered via children/meta snippets. */
  .auth-panel :global(.auth-panel__form) {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .auth-panel :global(.auth-panel__field) {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  .auth-panel :global(.auth-panel__error) {
    color: #a8331f;
    font-size: 0.82rem;
    font-weight: 500;
    letter-spacing: 0;
  }

  .auth-panel :global(.auth-panel__error--banner) {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.7rem 0.85rem;
    margin: 0;
    color: #8a2a18;
    font-size: 0.86rem;
    font-weight: 600;
    background: linear-gradient(180deg, rgba(255, 240, 234, 0.92), rgba(255, 230, 222, 0.78));
    border: 1px solid rgba(220, 90, 60, 0.22);
    border-radius: 0.85rem;
    box-shadow:
      0 8px 22px rgba(220, 90, 60, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.6);
  }

  .auth-panel :global(.auth-panel__error--banner svg) {
    flex: none;
    width: 1.05rem;
    height: 1.05rem;
    color: #c8421f;
  }

  .auth-panel :global(.auth-panel__helper) {
    margin: -0.25rem 0 0;
    color: rgba(16, 16, 20, 0.64);
    font-size: 0.86rem;
    font-weight: 500;
    line-height: 1.45;
    text-align: left;
  }
</style>
