<script lang="ts">
  import { LinkTvPanel } from "$lib/modules/display/host";
</script>

<!-- /dev/link-tv previews the page a TV's QR code opens, in the state this session is in (a
     visitor without an account sees the sign-up step). -->
<svelte:head>
  <title>Link TV preview</title>
</svelte:head>

<LinkTvPanel initialCode="ABC234" />
