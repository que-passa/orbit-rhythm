<script module lang="ts">
  let openSelectId = $state<string | null>(null)
  let nextSelectId = 0

  function claimSelectId(): string {
    nextSelectId += 1
    return `field-select-${nextSelectId}`
  }
</script>

<script lang="ts">
  type FieldOption = { value: string; label: string }

  let {
    label,
    value,
    options,
    variant = "inline",
    align,
    display,
    disabled = false,
    field,
    accent,
    ringScoped = false,
    onchange,
  }: {
    label: string
    value: string
    options: FieldOption[]
    variant?: "stack" | "inline"
    align?: "start" | "end"
    display?: string
    disabled?: boolean
    /** Sets `data-global-field` on the trigger (legacy CSS / wiring). */
    field?: string
    /** Ring accent color when editing layer-scoped meter/sub. */
    accent?: string
    ringScoped?: boolean
    onchange: (value: string) => void
  } = $props()

  const id = claimSelectId()
  let rootEl = $state<HTMLDivElement | null>(null)

  const open = $derived(openSelectId === id)
  const selected = $derived(options.find((option) => option.value === value) ?? options[0])
  const shown = $derived(display ?? selected?.label ?? value)
  const stacked = $derived(variant === "stack")

  function optionNodes(): HTMLElement[] {
    if (!rootEl) return []
    return [...rootEl.querySelectorAll<HTMLElement>(".field-select-option")]
  }

  function setOpen(next: boolean): void {
    if (disabled) return
    if (next) {
      openSelectId = id
      queueMicrotask(() => {
        const nodes = optionNodes()
        const selectedEl = nodes.find((el) => el.dataset.value === value) ?? nodes[0]
        selectedEl?.focus()
      })
    } else if (openSelectId === id) {
      openSelectId = null
    }
  }

  function toggle(): void {
    setOpen(!open)
  }

  function selectValue(next: string): void {
    onchange(next)
    setOpen(false)
  }

  function onTriggerKeydown(event: KeyboardEvent): void {
    if (disabled) return
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      setOpen(true)
    }
  }

  function onOptionKeydown(event: KeyboardEvent, index: number): void {
    const nodes = optionNodes()
    if (event.key === "ArrowDown") {
      event.preventDefault()
      nodes[(index + 1) % nodes.length]?.focus()
      return
    }
    if (event.key === "ArrowUp") {
      event.preventDefault()
      nodes[(index - 1 + nodes.length) % nodes.length]?.focus()
      return
    }
    if (event.key === "Home") {
      event.preventDefault()
      nodes[0]?.focus()
      return
    }
    if (event.key === "End") {
      event.preventDefault()
      nodes[nodes.length - 1]?.focus()
      return
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      selectValue(options[index]?.value ?? "")
      return
    }
    if (event.key === "Escape") {
      event.preventDefault()
      setOpen(false)
      rootEl?.querySelector<HTMLButtonElement>(".field-select-trigger")?.focus()
    }
  }

  function onWindowPointerDown(event: PointerEvent): void {
    if (!open) return
    const target = event.target
    if (!(target instanceof Node)) return
    if (rootEl?.contains(target)) return
    openSelectId = null
  }
</script>

<svelte:window onpointerdown={onWindowPointerDown} />

<div
  class="field-select"
  class:field-select--stack={stacked}
  class:field-select--start={align === "start"}
  class:is-open={open}
  class:is-disabled={disabled}
  class:has-accent={Boolean(accent)}
  class:is-ring-scoped={ringScoped}
  style:--field-accent={accent}
  bind:this={rootEl}
>
  <button
    type="button"
    class="field-select-trigger"
    data-global-field={field}
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-label={label}
    {disabled}
    onclick={(event) => {
      event.preventDefault()
      event.stopPropagation()
      toggle()
    }}
    onkeydown={onTriggerKeydown}
  >
    {#if stacked}
      <span class="field-select-value">{shown}</span>
      <span class="field-select-label">{label}</span>
    {:else}
      <span class="field-select-label">{label}</span>
      <span class="field-select-value">{shown}</span>
    {/if}
  </button>
  <ul class="field-select-menu" role="listbox" hidden={!open}>
    {#each options as option, index (option.value)}
      {@const isSelected = option.value === value}
      <li
        role="option"
        class="field-select-option"
        class:is-selected={isSelected}
        data-value={option.value}
        aria-selected={isSelected}
        tabindex="-1"
        onclick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          selectValue(option.value)
        }}
        onkeydown={(event) => onOptionKeydown(event, index)}
      >
        {option.label}
      </li>
    {/each}
  </ul>
</div>
