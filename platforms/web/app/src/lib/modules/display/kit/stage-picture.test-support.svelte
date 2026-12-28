<script lang="ts">
  import type { PictureResolver } from "@partyround/display-model";
  import type { ImageRef } from "@partyround/schema";
  import { setPictures } from "./pictures";
  import StagePicture from "./stage-picture.svelte";

  type Props = { image: ImageRef; resolve: PictureResolver | undefined };
  let { image, resolve }: Props = $props();

  // svelte-ignore state_referenced_locally
  if (resolve !== undefined) setPictures(resolve);
</script>

<StagePicture {image} size={{ width: 320, height: 240 }} radius={24} />
