<script lang="ts">
  import Icon from "./Icon.svelte"
  import { SOUND_OPTIONS, titleCase } from "$lib/labels"
  import { getProject } from "$lib/project.svelte"
  import type { SoundKind } from "$lib/types"

  const project = getProject()

  let open = $state(false)
  let rootEl = $state<HTMLDivElement | null>(null)

  const usedSounds = $derived(new Set(project.state.rings.map((ring) => ring.sound)))
  const options = $derived(
    SOUND_OPTIONS.filter((sound) => !usedSounds.has(sound)).map((sound) => ({
      value: sound,
      label: titleCase(sound),
    })),
  )
  const canAdd = $derived(options.length > 0)

  $effect(() => {
    if (open && !canAdd) open = false
  })

  function setOpen(next: boolean): void {
    if (next && !canAdd) return
    open = next
  }

  function toggle(event: MouseEvent): void {
    event.preventDefault()
    event.stopPropagation()
    setOpen(!open)
  }

  function pick(sound: SoundKind, event: MouseEvent): void {
    event.preventDefault()
    event.stopPropagation()
    project.addRing(sound)
    setOpen(false)
  }

  function onTriggerKeydown(event: KeyboardEvent): void {
    if (!canAdd) return
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      setOpen(true)
    } else if (event.key === "Escape" && open) {
      event.preventDefault()
      setOpen(false)
    }
  }

  function onOptionKeydown(event: KeyboardEvent, index: number): void {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      const sound = options[index]?.value
      if (sound) project.addRing(sound)
      setOpen(false)
      return
    }
    if (event.key === "Escape") {
      event.preventDefault()
      setOpen(false)
      rootEl?.querySelector<HTMLButtonElement>(".add-ring-trigger")?.focus()
    }
  }

  function onWindowPointerDown(event: PointerEvent): void {
    if (!open) return
    const target = event.target
    if (!(target instanceof Node)) return
    if (rootEl?.contains(target)) return
    setOpen(false)
  }
</script>

<svelte:window onpointerdown={onWindowPointerDown} />

<div class="add-ring-select" class:is-open={open} bind:this={rootEl}>
  <button
    type="button"
    class="btn-icon add-ring-trigger"
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-label={canAdd ? "Add ring" : "All sounds in use"}
    disabled={!canAdd}
    onclick={toggle}
    onkeydown={onTriggerKeydown}
  >
    <Icon name="plus" />
  </button>
  <ul class="field-select-menu add-ring-menu" role="listbox" hidden={!open}>
    {#each options as option, index (option.value)}
      <li
        role="option"
        class="field-select-option"
        aria-selected={false}
        tabindex="-1"
        onclick={(event) => pick(option.value, event)}
        onkeydown={(event) => onOptionKeydown(event, index)}
      >
        {option.label}
      </li>
    {/each}
  </ul>
</div>
