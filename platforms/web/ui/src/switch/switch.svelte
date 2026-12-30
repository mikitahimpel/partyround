<script lang="ts">
  type Props = {
    /** Unset reads as off, so a setting a draft has not chosen yet can bind straight to it. */
    checked?: boolean;
    label: string;
    disabled?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    class?: string;
  };

  let {
    checked = $bindable(),
    label,
    disabled = false,
    onCheckedChange,
    class: className,
  }: Props = $props();

  const on = $derived(checked === true);

  function toggle() {
    checked = !on;
    onCheckedChange?.(checked);
  }
</script>

<!-- An on/off setting: a capsule track with a thumb, and its label beside it. The whole line is
     the control, so a finger needs no aim. -->
<button
  type="button"
  role="switch"
  aria-checked={on}
  class={["switch", className]}
  data-slot="switch"
  {disabled}
  onclick={toggle}
>
  <span class="switch__track" aria-hidden="true"><span class="switch__thumb"></span></span>
  <span class="switch__label">{label}</span>
</button>

<style>
  .switch {
    --switch-height: var(--space-7);
    --switch-width: calc(var(--switch-height) * 1.7);
    --switch-gap: var(--space-0_5);
    --focus-ring-offset: var(--focus-ring-inset);
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--control-height-md);
    padding: 0;
    border: 0;
    border-radius: var(--control-radius);
    background: transparent;
    color: var(--color-foreground);
    font: inherit;
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
    text-align: left;
    cursor: pointer;
  }

  .switch:disabled {
    cursor: default;
    opacity: 0.5;
  }

  .switch__track {
    position: relative;
    flex-shrink: 0;
    width: var(--switch-width);
    height: var(--switch-height);
    border-radius: var(--pill-radius);
    background: var(--color-fill-active);
    transition: background-color var(--duration-fast) ease;
  }

  .switch__thumb {
    position: absolute;
    top: var(--switch-gap);
    left: var(--switch-gap);
    width: calc(var(--switch-height) - 2 * var(--switch-gap));
    height: calc(var(--switch-height) - 2 * var(--switch-gap));
    border-radius: var(--pill-radius);
    background: var(--color-face);
    box-shadow: var(--face-elevation);
    transition: translate var(--duration-spring-snappy) var(--ease-spring-snappy);
  }

  .switch[aria-checked="true"] .switch__track {
    background: var(--color-live);
  }

  .switch[aria-checked="true"] .switch__thumb {
    translate: calc(var(--switch-width) - var(--switch-height)) 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .switch__thumb {
      transition: none;
    }
  }
</style>
