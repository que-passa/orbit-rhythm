<script lang="ts">
  import { onMount } from "svelte"
  import OrbitHub from "./OrbitHub.svelte"
  import OrbitSvg from "./OrbitSvg.svelte"
  import { playheadArcPath, playheadOriginDegrees, playheadProgressPercent } from "$lib/geometry"
  import { clamp } from "$lib/labels"
  import { displayedPhase } from "$lib/generator"
  import { cycleBeats } from "$lib/meter"
  import {
    isTypingTarget,
    nearestHitOnRing,
    nearestRingFromPointer,
    subdivisionStepAt,
  } from "$lib/pointer"
  import type { Ring } from "$lib/types"
  import { getProject } from "$lib/project.svelte"

  const VELOCITY_DRAG_PX = 120
  const DOUBLE_CLICK_MS = 320

  type VelocityDrag = {
    ringId: string
    hitId: string
    startY: number
    startVelocity: number
  }

  type ClickMemory = {
    time: number
    ringId: string
    step: number
  }

  const project = getProject()

  let playheadEl: SVGPathElement | null = $state(null)
  let hubEl: HTMLButtonElement | null = $state(null)
  let svgEl: SVGSVGElement | null = $state(null)
  let dragHit: VelocityDrag | null = $state(null)
  let lastClick: ClickMemory | null = null

  function tryCellDoubleClick(ring: Ring, displayPhase: number, now: number): boolean {
    const step = subdivisionStepAt(ring, displayPhase)

    if (
      lastClick &&
      lastClick.ringId === ring.id &&
      lastClick.step === step &&
      now - lastClick.time <= DOUBLE_CLICK_MS
    ) {
      project.toggleCellAt(ring.id, displayPhase)
      lastClick = null
      project.selectRing(ring.id)
      return true
    }

    lastClick = { time: now, ringId: ring.id, step }
    return false
  }

  const playheadResolution = $derived(
    Math.max(1, ...project.state.rings.map((ring) => ring.resolution), 16),
  )

  onMount(() => {
    let frameId = 0

    const tick = (): void => {
      const phase = project.audio.getPhase()

      if (playheadEl) {
        playheadEl.setAttribute("d", playheadArcPath(phase, playheadResolution))
      }
      if (hubEl) {
        hubEl.style.setProperty(
          "--hub-progress",
          String(playheadProgressPercent(phase, playheadResolution)),
        )
        hubEl.style.setProperty(
          "--hub-from",
          `${playheadOriginDegrees(playheadResolution)}deg`,
        )
      }

      frameId = requestAnimationFrame(tick)
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  })

  function onHitPointerDown(ringId: string, hitId: string, event: PointerEvent): void {
    if (event.altKey) {
      project.removeHitFromRing(ringId, hitId)
      project.selectRing(ringId)
      return
    }
    const ring = project.state.rings.find((candidate) => candidate.id === ringId)
    const hit = ring?.hits.find((candidate) => candidate.id === hitId)
    if (!ring || !hit) return

    if (tryCellDoubleClick(ring, displayedPhase(ring, hit, cycleBeats(project.meterFrame())), event.timeStamp)) return

    project.selectRing(ringId, hitId)
    dragHit = {
      ringId,
      hitId,
      startY: event.clientY,
      startVelocity: hit.velocity,
    }
    event.preventDefault()
  }

  function onHitSelect(ringId: string, hitId: string): void {
    project.selectRing(ringId, hitId)
  }

  function onSvgPointerDown(event: PointerEvent): void {
    if (!svgEl) return
    if ((event.target as Element | null)?.closest?.(".hit-target")) return

    const pick = nearestRingFromPointer(
      svgEl,
      event,
      project.state.rings,
      project.state.selectedRingId,
    )
    if (!pick) {
      if (project.state.selectedRingId) project.clearSelection()
      return
    }

    const { ring, phase } = pick

    if (tryCellDoubleClick(ring, phase, event.timeStamp)) return

    const existing = nearestHitOnRing(ring, phase, cycleBeats(project.meterFrame()))
    project.selectRing(ring.id, existing?.id ?? null)
  }

  function onWindowPointerMove(event: PointerEvent): void {
    if (!dragHit) return
    const deltaY = dragHit.startY - event.clientY
    const velocity = clamp(dragHit.startVelocity + deltaY / VELOCITY_DRAG_PX, 0.05, 1)
    project.setHitVelocityById(dragHit.ringId, dragHit.hitId, velocity)
  }

  function onWindowPointerUp(): void {
    dragHit = null
  }

  function onWindowPointerCancel(): void {
    dragHit = null
  }

  function onWindowKeydown(event: KeyboardEvent): void {
    if (event.code === "Space" || event.key === " ") {
      if (isTypingTarget(event.target)) return
      if (event.target instanceof Element && event.target.closest(".field-select")) return
      event.preventDefault()
      void project.togglePlayback()
      return
    }

    if (event.key === "Escape") {
      if (event.defaultPrevented) return
      if (document.querySelector(".field-select.is-open")) return
      if (isTypingTarget(event.target)) return
      if (project.cancelArmedRemove()) {
        event.preventDefault()
        return
      }
      if (project.state.selectedHitId) {
        event.preventDefault()
        project.clearHitSelection()
        return
      }
      if (!project.state.selectedRingId) return
      event.preventDefault()
      project.clearSelection()
      return
    }

    if (event.key === "Delete" || event.key === "Backspace") {
      if (isTypingTarget(event.target)) return
      if (!project.state.selectedHitId) return
      event.preventDefault()
      project.removeSelectedHit()
      return
    }

    if (isTypingTarget(event.target)) return
    if (event.target instanceof Element && event.target.closest(".knob-shell, .field-select, .bpm-control, .add-ring-select, .settings-menu")) {
      return
    }
    if (document.querySelector(".field-select.is-open, .settings-menu.is-open")) return

    if (event.key === "ArrowLeft" || event.key === "[") {
      event.preventDefault()
      project.selectAdjacentRing(-1)
      return
    }
    if (event.key === "ArrowRight" || event.key === "]") {
      event.preventDefault()
      project.selectAdjacentRing(1)
      return
    }

    if (event.key >= "1" && event.key <= "9" && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const tabIndex = Number(event.key) - 1
      if (tabIndex < project.state.rings.length) {
        event.preventDefault()
        project.selectRingAtTab(tabIndex)
      }
    }
  }
</script>

<svelte:window
  onpointermove={onWindowPointerMove}
  onpointerup={onWindowPointerUp}
  onpointercancel={onWindowPointerCancel}
  onkeydown={onWindowKeydown}
/>

<OrbitSvg
  rings={project.state.rings}
  selectedRingId={project.state.selectedRingId}
  selectedHitId={project.state.selectedHitId}
  meterFrame={project.meterFrame()}
  playing={project.playing}
  bind:playheadEl
  bind:svgEl
  onpointerdown={onSvgPointerDown}
  {onHitPointerDown}
  {onHitSelect}
/>
<OrbitHub bind:hubEl />
