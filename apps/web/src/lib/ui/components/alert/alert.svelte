<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    variant?: "default" | "error";
    class?: string;
    children: Snippet;
  };
  let { variant = "default", class: className = "", children }: Props = $props();
</script>

<div class="app-alert {variant === 'error' ? 'app-alert--error' : ''} {className}">
  {@render children()}
</div>

<style>
  .app-alert {
    padding: 0.95rem 1rem;
    color: rgba(16, 16, 20, 0.68);
    font-size: 0.92rem;
    font-weight: 700;
    background: rgba(255, 255, 255, 0.64);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: 0.5rem;
  }

  .app-alert--error {
    color: #8a2a18;
    background: linear-gradient(180deg, rgba(255, 240, 234, 0.92), rgba(255, 230, 222, 0.78));
    border-color: rgba(220, 90, 60, 0.22);
    box-shadow:
      0 8px 22px rgba(220, 90, 60, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.6);
  }
</style>
