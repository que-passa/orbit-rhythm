<script lang="ts">
  let {
    label,
    pressed,
    display,
    disabled = false,
    field,
    accent,
    ringScoped = false,
    ontoggle,
  }: {
    label: string
    pressed: boolean
    display: string
    disabled?: boolean
    /** Sets `data-global-field` on the trigger (legacy CSS / wiring). */
    field?: string
    /** Ring accent color when editing layer-scoped meter/sub. */
    accent?: string
    ringScoped?: boolean
    ontoggle: () => void
  } = $props()
</script>

<div
  class="field-toggle field-toggle--stack"
  class:is-disabled={disabled}
  class:has-accent={Boolean(accent)}
  class:is-ring-scoped={ringScoped}
  class:is-pressed={pressed}
  style:--field-accent={accent}
>
  <button
    type="button"
    class="field-toggle-trigger"
    data-global-field={field}
    aria-pressed={pressed}
    aria-label={label}
    {disabled}
    onclick={(event) => {
      event.preventDefault()
      event.stopPropagation()
      ontoggle()
    }}
  >
    <span class="field-toggle-value">{display}</span>
    <span class="field-toggle-label">{label}</span>
  </button>
</div>
