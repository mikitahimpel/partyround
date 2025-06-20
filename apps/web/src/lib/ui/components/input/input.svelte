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
      "selection:bg-primary dark:bg-input/30 selection:text-primary-foreground border-input ring-offset-background placeholder:text-muted-foreground flex h-12 w-full min-w-0 rounded-2xl border-2 border-black bg-white px-4 pt-2 text-lg font-clash font-bold outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-50 md:text-xl",
      "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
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
      "border-input selection:bg-primary dark:bg-input/30 selection:text-primary-foreground ring-offset-background placeholder:text-muted-foreground flex h-12 w-full min-w-0 rounded-2xl border-2 border-black bg-white px-4 py-2 text-lg font-clash font-bold outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-50 md:text-xl",
      "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]",
      "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive active:scale-95",
      className,
    )}
    {type}
    bind:value
    {...restProps}
  />
{/if}
