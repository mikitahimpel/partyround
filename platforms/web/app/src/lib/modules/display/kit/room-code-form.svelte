<script lang="ts">
  import { stageColors } from "@partyround/display-model";
  import { nativeTokens } from "@partyround/tokens";
  import { materialCss } from "./material";
  import StageText from "./stage-text.svelte";

  // The room-code field, in canvas pixels (one per tvOS point) like every size on this stage;
  // the site's rem tokens would scale with the browser, not the 1920 canvas.
  const FIELD_HEIGHT = 64;
  const FIELD = {
    gap: 12,
    labelGap: 10,
    inputInset: 20,
    buttonInset: 28,
  } as const;

  type Props = {
    /** The display's own address; the code goes to it as `?room=`. */
    liveUrl: string;
    label: string;
    submit: string;
    /** The code tried last, to correct rather than type again. */
    code?: string;
  };
  let { liveUrl, label, submit, code = "" }: Props = $props();
</script>

<!-- A room's own code, to show it here read only: a plain GET form, no script. Room codes are six
     letters and digits, as the placeholder shows. -->
<form
    class="room-code"
    method="get"
    action={liveUrl}
    style="gap: {FIELD.labelGap}px"
  >
    <label for="display-room-code">
      <StageText role="body" color={stageColors.text}>{label}</StageText>
    </label>
    <div class="room-code__row" style="gap: {FIELD.gap}px">
      <input
        id="display-room-code"
    value={code}
        name="room"
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
        maxlength="16"
        placeholder="ABC123"
        style="background: {stageColors.well}; color: {stageColors.text};
          border-radius: {nativeTokens.radius.field}px; height: {FIELD_HEIGHT}px;
          padding: 0 {FIELD.inputInset}px"
      />
      <button
        type="submit"
        style="background: {stageColors.cream}; color: {stageColors.ink};
          border-radius: {nativeTokens.radius.capsule}px;
          box-shadow: {materialCss('face')}; height: {FIELD_HEIGHT}px;
          padding: 0 {FIELD.buttonInset}px"
      >
        {submit}
      </button>
    </div>
  </form>

<style>
  /* Beside the QR, as the other way onto this screen: a room's own code, read only. */
  .room-code {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  .room-code__row {
    display: flex;
  }

  .room-code input {
    flex: 1;
    min-width: 0;
    border: 0;
    font: 700 32px / 1 ui-monospace, monospace;
    letter-spacing: 4px;
    text-transform: uppercase;
  }

  .room-code button {
    border: 0;
    font: 700 28px / 1 system-ui, sans-serif;
    cursor: pointer;
  }
</style>
