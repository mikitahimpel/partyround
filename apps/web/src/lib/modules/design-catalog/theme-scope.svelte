<script lang="ts">
  import type { ThemeName } from "@partyround/design-tokens";

  type Props = {
    theme: ThemeName;
  };

  let { theme }: Props = $props();

  // Overlays portal to <body>, so the theme goes on <html> rather than a wrapper element.
  $effect(() => {
    const root = document.documentElement;
    const previous = root.dataset.theme;
    root.dataset.theme = theme;
    return () => {
      root.dataset.theme = previous;
    };
  });
</script>
