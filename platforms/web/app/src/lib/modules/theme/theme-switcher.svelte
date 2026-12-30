<script lang="ts">
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import * as m from "$lib/paraglide/messages";
  import { decodePreference, encodePreference, ThemeEvent } from "./theme-preference";
  import { getThemeStore } from "./theme-store.svelte";

  const themeStore = getThemeStore();

  const options = $derived([
    { value: "system", label: m.theme_system() },
    { value: "light", label: m.theme_light() },
    { value: "dark", label: m.theme_dark() },
  ]);

  const value = $derived(encodePreference(themeStore.preference()));

  function choose(stored: string) {
    themeStore.dispatch(ThemeEvent.Chosen({ preference: decodePreference(stored) }));
  }
</script>

<SegmentedControl {options} {value} size="chrome" label={m.theme_label()} onValueChange={choose} />
