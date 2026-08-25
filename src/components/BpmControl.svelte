<script lang="ts">
  import { tick } from "svelte"
  import { BPM_MAX, BPM_MIN, getProject } from "$lib/project.svelte"

  const project = getProject()

  let editing = $state(false)
  let editValue = $state("")
  let inputEl = $state<HTMLInputElement | null>(null)
  let controlEl = $state<HTMLDivElement | null>(null)

  let drag: { startY: number; startBpm: number; moved: boolean; pointerId: number } | null = null

  async function beginEdit(): Promise<void> {
    editing = true
    editValue = String(project.state.bpm)
    await tick()
    inputEl?.focus()
    inputEl?.select()
  }

  function commitEdit(commit: boolean): void {
    if (!editing) return
    if (commit) {
      const parsed = Number(editValue)
      project.setBpm(Number.isFinite(parsed) ? parsed : project.state.bpm)
    }
    editing = false
    controlEl?.blur()
  }

  function onPointerDown(event: PointerEvent): void {
    if (editing) return
    if ((event.target as Element).closest(".top-bpm-input")) return
    event.preventDefault()
    controlEl?.setPointerCapture(event.pointerId)
    drag = {
      startY: event.clientY,
      startBpm: project.state.bpm,
      moved: false,
      pointerId: event.pointerId,
    }
  }

  function onPointerMove(event: PointerEvent): void {
    if (!drag || editing) return
    const delta = drag.startY - event.clientY
    if (Math.abs(delta) >= 3) drag.moved = true
    project.setBpm(Math.round(drag.startBpm + delta / 2))
  }

  function onPointerUp(): void {
    if (!drag) return
    const moved = drag.moved
    const pointerId = drag.pointerId
    drag = null
    try {
      controlEl?.releasePointerCapture(pointerId)
    } catch {
      /* already released */
    }
    if (!moved) void beginEdit()
  }

  function onPointerCancel(): void {
    if (!drag) return
    const pointerId = drag.pointerId
    drag = null
    try {
      controlEl?.releasePointerCapture(pointerId)
    } catch {
      /* already released */
    }
  }

  function onKeydown(event: KeyboardEvent): void {
    if (editing) return
    if (event.defaultPrevented) return
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      void beginEdit()
      return
    }
    if (event.key === "ArrowUp" || event.key === "ArrowRight") {
      event.preventDefault()
      project.setBpm(project.state.bpm + (event.shiftKey ? 10 : 1))
      return
    }
    if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
      event.preventDefault()
      project.setBpm(project.state.bpm - (event.shiftKey ? 10 : 1))
    }
  }

  function onInputKeydown(event: KeyboardEvent): void {
    if (event.key === "Enter") {
      event.preventDefault()
      event.stopPropagation()
      commitEdit(true)
    } else if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      commitEdit(false)
    }
  }
</script>

<div
  class="top-bpm"
  tabindex="0"
  role="slider"
  aria-label="BPM"
  aria-valuemin={BPM_MIN}
  aria-valuemax={BPM_MAX}
  aria-valuenow={project.state.bpm}
  title="Drag up/down · click to edit"
  bind:this={controlEl}
  onpointerdown={onPointerDown}
  onpointermove={onPointerMove}
  onpointerup={onPointerUp}
  onpointercancel={onPointerCancel}
  onkeydown={onKeydown}
>
  {#if editing}
    <input
      class="top-bpm-input"
      type="number"
      min={BPM_MIN}
      max={BPM_MAX}
      aria-label="BPM"
      bind:this={inputEl}
      bind:value={editValue}
      onkeydown={onInputKeydown}
      onblur={() => commitEdit(true)}
    />
  {:else}
    <span class="top-bpm-value">{project.state.bpm}</span>
  {/if}
  <span class="top-bpm-unit">BPM</span>
</div>
