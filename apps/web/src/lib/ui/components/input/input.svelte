<script lang="ts">
  import type {
    HTMLInputAttributes,
    HTMLInputTypeAttribute,
  } from "svelte/elements";
  import { cn, type WithElementRef } from "$lib/ui/utils.js";

  type InputType = Exclude<HTMLInputTypeAttribute, "file">;

  type Props = WithElementRef<
    Omit<HTMLInputAttributes, "type"> &
      (
        | { type: "file"; files?: FileList }
        | { type?: InputType; files?: undefined }
      )
  >;

  let {
    ref = $bindable(null),
    value = $bindable(),
    type,
    files = $bindable(),
    class: className,
    ...restProps
  }: Props = $props();
</script>

{#if type === "file"}
  <input
    bind:this={ref}
    data-slot="input"
    class={cn(
      "selection:bg-primary dark:bg-input/30 selection:text-primary-foreground placeholder:text-neutral-400 flex h-11 w-full min-w-0 rounded-lg border border-neutral-950/12 bg-white/78 px-3.5 pt-2 text-sm font-medium text-neutral-950 outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-50",
      "focus-visible:border-neutral-950/28 focus-visible:ring-ring/45 focus-visible:ring-[3px]",
      "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
      className,
    )}
    type="file"
    bind:files
    bind:value
    {...restProps}
  />
{:else}
  <input
    bind:this={ref}
    data-slot="input"
    class={cn(
      "selection:bg-primary dark:bg-input/30 selection:text-primary-foreground placeholder:text-neutral-400 flex h-11 w-full min-w-0 rounded-lg border border-neutral-950/12 bg-white/78 px-3.5 py-2 text-sm font-medium text-neutral-950 outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-50",
      "focus-visible:border-neutral-950/28 focus-visible:ring-ring/45 focus-visible:ring-[3px]",
      "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
      className,
    )}
    {type}
    bind:value
    {...restProps}
  />
{/if}
