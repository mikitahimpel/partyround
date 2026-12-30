<script lang="ts">
  import { untrack } from "svelte";
  import { ImagePlus, Sparkles, X } from "@lucide/svelte";
  import { Exit } from "effect";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    generateImageAtom,
    imageSrcAtom,
    isBusy,
    stepUploadAtom,
    toImageRef,
    UploadEvent,
    UploadFailure,
    uploadImageAtom,
    uploadStateAtom,
  } from "@partyround/client-session";
  import { IMAGE_CONTENT_TYPES } from "@partyround/protocol-images";
  import type { ImageRef } from "@partyround/schema";
  import { Alert } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { capabilitiesAtom } from "$lib/core";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    /** Keys this slot's upload state, e.g. "q3" or "q3/b". */
    uploadKey: string;
    image: ImageRef | undefined;
    /** The item's own text, which a drawn picture is made from. */
    prompt: string;
    size?: "large" | "compact";
    onChange: (image: ImageRef | undefined) => void;
  };

  let { uploadKey, image, prompt, size = "large", onChange }: Props = $props();

  const registry = getAtomRegistry();
  // A slot keeps its key for its life: lists key their items, so the actions mount once.
  const slotKey = untrack(() => uploadKey);
  const upload = useAtomAction(uploadImageAtom(slotKey));
  const draw = useAtomAction(generateImageAtom(slotKey));
  const uploadState = $derived(fromAtom(uploadStateAtom(slotKey)).current);
  const src = $derived(image === undefined ? undefined : fromAtom(imageSrcAtom(image.imageId)).current);
  const busy = $derived(isBusy(uploadState));
  // Drawing needs the API's image model; without it only uploads are offered.
  const capabilities = fromAtom(capabilitiesAtom);
  const canDraw = $derived(capabilities.current.imageGeneration);

  let input = $state<HTMLInputElement>();
  let dragging = $state(false);
  let broken = $state(false);

  $effect(() => {
    void image?.imageId;
    broken = false;
  });

  const step = (event: UploadEvent) => registry.set(stepUploadAtom, { slot: slotKey, event });

  async function send(file: File) {
    const exit = await upload.trigger({ file, alt: image?.alt ?? prompt.trim() });
    if (Exit.isSuccess(exit)) onChange(toImageRef(exit.value));
  }

  async function drawPicture() {
    const text = prompt.trim();
    if (text === "" || busy) return;
    step(UploadEvent.DrawStarted());
    const exit = await draw.trigger({ payload: { prompt: text } });
    if (Exit.isFailure(exit)) {
      step(UploadEvent.Failed({ reason: UploadFailure.Refused({ message: m.library_image_error_draw() }) }));
      return;
    }
    step(UploadEvent.Stored({ image: exit.value }));
    onChange(toImageRef(exit.value));
  }

  function firstImage(files: FileList | null | undefined) {
    return [...(files ?? [])].find((file) => file.type.startsWith("image/")) ?? files?.[0];
  }

  function pick(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) void send(file);
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    dragging = false;
    const file = firstImage(event.dataTransfer?.files);
    if (file && !busy) void send(file);
  }

  function paste(event: ClipboardEvent) {
    const file = firstImage(event.clipboardData?.files);
    if (!file || busy) return;
    event.preventDefault();
    void send(file);
  }

  function setAlt(value: string) {
    if (!image) return;
    const alt = value.trim();
    onChange(alt === "" ? { imageId: image.imageId } : { imageId: image.imageId, alt: value });
  }

  const failureText = (reason: UploadFailure) =>
    UploadFailure.$match(reason, {
      WrongType: () => m.library_image_error_type(),
      TooLarge: () => m.library_image_error_size(),
      Offline: () => m.library_image_error_offline(),
      Refused: ({ message }) => message || m.library_image_error_refused(),
    });
</script>

<div
  class={["slot", `slot--${size}`, dragging && "slot--dragging"]}
  role="group"
  aria-label={image ? m.library_image_replace() : m.library_image_add()}
  ondragover={(event) => {
    event.preventDefault();
    dragging = true;
  }}
  ondragleave={() => (dragging = false)}
  ondrop={drop}
  onpaste={paste}
>
  <input
    bind:this={input}
    class="slot__file"
    type="file"
    accept={IMAGE_CONTENT_TYPES.join(",")}
    tabindex="-1"
    onchange={pick}
  />

  {#if image}
    <div class="slot__picture">
      {#if src && !broken}
        <img src={src} alt={image.alt ?? ""} onerror={() => (broken = true)} />
      {:else}
        <span class="slot__unavailable">{m.library_image_unavailable()}</span>
      {/if}
    </div>
    <div class="slot__details">
      <Input
        value={image.alt ?? ""}
        placeholder={m.library_image_alt_placeholder()}
        aria-label={m.library_image_alt_label()}
        oninput={(event) => setAlt(event.currentTarget.value)}
      />
      <div class="slot__actions">
        <Button variant="secondary" size="sm" disabled={busy} onclick={() => input?.click()}>
          <ImagePlus aria-hidden="true" />
          {m.library_image_replace()}
        </Button>
        <Button variant="ghost" size="sm" disabled={busy} onclick={() => onChange(undefined)}>
          <X aria-hidden="true" />
          {m.library_image_remove()}
        </Button>
      </div>
    </div>
  {:else if size === "compact"}
    <div class="slot__empty">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={m.library_image_add()}
        title={m.library_image_add()}
        disabled={busy}
        onclick={() => input?.click()}
      >
        <ImagePlus aria-hidden="true" />
      </Button>
      {#if canDraw}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={m.library_image_generate()}
        title={prompt.trim() === "" ? m.library_image_needs_text() : m.library_image_generate()}
        disabled={busy || prompt.trim() === ""}
        onclick={drawPicture}
      >
        <Sparkles aria-hidden="true" />
      </Button>
      {/if}
    </div>
  {:else}
    <div class="slot__empty">
      <Button variant="secondary" size="sm" disabled={busy} onclick={() => input?.click()}>
        <ImagePlus aria-hidden="true" />
        {m.library_image_add()}
      </Button>
      {#if canDraw}
      <Button
        variant="ghost"
        size="sm"
        disabled={busy || prompt.trim() === ""}
        title={prompt.trim() === "" ? m.library_image_needs_text() : undefined}
        onclick={drawPicture}
      >
        <Sparkles aria-hidden="true" />
        {m.library_image_generate()}
      </Button>
      {/if}
      <span class="slot__hint">{dragging ? m.library_image_drop_here() : m.library_image_drop_hint()}</span>
    </div>
  {/if}

  {#if uploadState._tag === "Uploading"}
    <div class="slot__status" role="status">
      <span>{m.library_image_uploading({ percent: Math.round(uploadState.progress * 100) })}</span>
      <progress max="1" value={uploadState.progress}></progress>
    </div>
  {:else if uploadState._tag === "Drawing"}
    <div class="slot__status" role="status">
      <span>{m.library_image_drawing()}</span>
      <progress></progress>
    </div>
  {:else if uploadState._tag === "Failed"}
    <Alert variant="error" class="slot__error">
      <span>{failureText(uploadState.reason)}</span>
      <Button variant="secondary" size="sm" onclick={() => step(UploadEvent.Dismissed())}>
        {m.library_image_dismiss()}
      </Button>
    </Alert>
  {/if}
</div>

<style>
  .slot {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--space-2) var(--space-3);
    align-items: start;
    border-radius: var(--control-radius);
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .slot--dragging {
    background: var(--color-fill);
    outline: 2px dashed var(--color-border-strong, var(--color-border));
    outline-offset: 2px;
  }
  .slot__file {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }
  .slot__picture {
    display: grid;
    place-items: center;
    overflow: hidden;
    border: 1px solid var(--color-border);
    border-radius: var(--control-radius);
    background: var(--color-fill);
    aspect-ratio: 4 / 3;
  }
  .slot--large .slot__picture {
    width: 9rem;
  }
  .slot--compact .slot__picture {
    width: 4.5rem;
  }
  .slot__picture img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .slot__unavailable {
    padding: var(--space-2);
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    text-align: center;
  }
  .slot__details {
    display: grid;
    gap: var(--space-2);
    min-width: 0;
  }
  .slot__actions,
  .slot__empty {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
  }
  .slot__empty {
    grid-column: 1 / -1;
  }
  .slot__hint {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }
  .slot__status {
    grid-column: 1 / -1;
    display: flex;
    gap: var(--space-2);
    align-items: center;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }
  .slot__status progress {
    flex: 1;
    height: 0.375rem;
    accent-color: var(--color-accent, currentColor);
  }
  .slot :global(.slot__error) {
    grid-column: 1 / -1;
    display: flex;
    gap: var(--space-2);
    align-items: center;
    justify-content: space-between;
  }
  @media (max-width: 40rem) {
    .slot--large .slot__picture {
      width: 6.5rem;
    }
  }
</style>
