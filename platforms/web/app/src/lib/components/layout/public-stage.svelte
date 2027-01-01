<script lang="ts">
  import type { Snippet } from "svelte";
  import PublicFooter from "./public-footer.svelte";
  import PublicHeader from "./public-header.svelte";

  type Props = {
    variant?: "default" | "landing" | "auth";
    /** The full header everywhere; "minimal" only where leaving would break a flow (OAuth). */
    header?: "full" | "minimal";
    class?: string;
    children: Snippet;
  };
  let { variant = "default", header = "full", class: className = "", children }: Props = $props();
</script>

<div class="public-stage public-stage--{variant}">
  <PublicHeader variant={header} />
  <main class="public-stage__main {className}">
    {@render children()}
  </main>
  <PublicFooter />
</div>

<style>
  .public-stage {
    --public-content-width: 76rem;
    --public-gutter: clamp(1rem, 4vw, 2.5rem);
    --public-header-height: 3.5rem;
    /* The one gap between sections of a public page, tighter on a phone. */
    --public-section-gap: clamp(var(--space-16), 8vw, var(--space-24));
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
    /* The header is fixed over the page's top: its bar and the safe area above it. */
    padding-top: calc(var(--public-header-height) + var(--safe-top));
    overflow-x: clip;
    color: var(--color-foreground);
    background: var(--color-background);
  }

  /* A jump to an anchor stops below the fixed header, not under it. */
  :global(html:has(.public-stage)) {
    scroll-padding-top: calc(var(--space-14) + var(--safe-top));
  }

  .public-stage__main {
    display: flex;
    flex: 1;
    flex-direction: column;
  }

  /* On a wide screen the form and its art fill the first screen; on a phone the form is
     shorter than the screen, and stretching it would push the footer a screen away. */
  @media (min-width: 960px) {
    .public-stage--auth .public-stage__main {
      min-height: calc(100dvh - var(--public-header-height));
    }
  }
</style>
