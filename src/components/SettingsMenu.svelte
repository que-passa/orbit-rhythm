<script lang="ts">
  import FieldSelect from "./FieldSelect.svelte"
  import { captureCycle } from "$lib/capture"
  import { encodeMidi, midiBlob } from "$lib/midi-export"
  import { getProject } from "$lib/project.svelte"

  const project = getProject()

  const probOptions = [
    { value: "random", label: "Random" },
    { value: "seeded", label: "Seeded" },
  ]

  const seedDisabled = $derived(project.state.probabilityMode === "random")

  let open = $state(false)
  let rootEl = $state<HTMLDivElement | null>(null)

  function setOpen(next: boolean): void {
    open = next
  }

  function toggle(event: MouseEvent): void {
    event.preventDefault()
    event.stopPropagation()
    setOpen(!open)
  }

  function onSeedInput(event: Event): void {
    const target = event.currentTarget
    if (!(target instanceof HTMLInputElement)) return
    project.setSeed(Number(target.value))
  }

  function exportMidi(): void {
    const blob = midiBlob(encodeMidi(captureCycle(project.getSnapshot())))
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "orbit-cycle.mid"
    link.click()
    URL.revokeObjectURL(url)
  }

  function onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      setOpen(!open)
    } else if (event.key === "Escape" && open) {
      event.preventDefault()
      setOpen(false)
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

<div class="settings-menu" class:is-open={open} bind:this={rootEl}>
  <button
    type="button"
    class="btn-quiet add-ring settings-menu-trigger"
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-label="Settings"
    onclick={toggle}
    onkeydown={onTriggerKeydown}
  >
    SETTINGS
  </button>

  <div class="settings-menu-panel" hidden={!open} role="dialog" aria-label="Settings">
    <FieldSelect
      label="Prob"
      field="probabilityMode"
      align="start"
      value={project.state.probabilityMode}
      options={probOptions}
      onchange={(value) => project.setProbabilityMode(value === "seeded" ? "seeded" : "random")}
    />
    <label class="field-select field-select--input" class:is-disabled={seedDisabled}>
      <span class="field-select-label">Seed</span>
      <input
        type="number"
        class="field-select-input"
        data-global-field="seed"
        value={project.state.seed}
        disabled={seedDisabled}
        aria-label="Seed"
        oninput={onSeedInput}
        onchange={onSeedInput}
      />
    </label>
    <button type="button" class="btn-quiet settings-export" onclick={exportMidi}>
      Export MIDI
    </button>
  </div>
</div>
