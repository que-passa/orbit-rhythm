<script lang="ts">
  import HitPad from "./HitPad.svelte"
  import { annularSectorPath, ringLayout, stepCellPhases } from "$lib/geometry"
  import { cycleBeats, stepsPerBeat, type MeterFrame } from "$lib/meter"
  import { ringAccent } from "$lib/ring-colors"
  import type { Ring } from "$lib/types"

  let {
    ring,
    index,
    layoutIndex,
    ringCount,
    selectedRingId,
    selectedHitId,
    meterFrame,
    onHitPointerDown,
    onHitSelect,
  }: {
    ring: Ring
    index: number
    layoutIndex: number
    ringCount: number
    selectedRingId: string | null
    selectedHitId: string | null
    meterFrame: MeterFrame
    onHitPointerDown: (ringId: string, hitId: string, event: PointerEvent) => void
    onHitSelect: (ringId: string, hitId: string) => void
  } = $props()

  const layout = $derived(ringLayout(ringCount, layoutIndex))
  const isSelectedRing = $derived(ring.id === selectedRingId)
  const accent = $derived(ringAccent(index))
  const cell = $derived(1 / Math.max(1, ring.resolution))
  const radialGap = $derived(Math.max(0.8, layout.laneHalf * 0.06))
  const cellInner = $derived(layout.radius - layout.laneHalf + radialGap)
  const cellOuter = $derived(layout.radius + layout.laneHalf - radialGap)
  const phaseGap = $derived(Math.min(cell * 0.06, 0.004))
  const beatSteps = $derived(Math.max(1, stepsPerBeat(ring, meterFrame)))
  const beatsPerCycle = $derived(cycleBeats(meterFrame))

  const gridCells = $derived(
    Array.from({ length: ring.resolution }, (_, step) => {
      const { start, end } = stepCellPhases(step, ring.resolution, phaseGap)
      return {
        step,
        strong: step % beatSteps === 0,
        d: annularSectorPath(cellInner, cellOuter, start, end),
      }
    }),
  )
</script>

<g
  class="ring-group"
  class:selected={isSelectedRing}
  class:muted={ring.muted}
  data-ring-id={ring.id}
  style:--ring-accent={accent}
>
  {#each gridCells as cellItem (cellItem.step)}
    <path
      class="subdivision-cell"
      class:strong={cellItem.strong}
      d={cellItem.d}
    />
  {/each}
  {#each ring.hits as hit (hit.id)}
    <HitPad
      {ring}
      {hit}
      radius={layout.radius}
      laneHalf={layout.laneHalf}
      accent={accent}
      selected={hit.id === selectedHitId && isSelectedRing}
      {beatsPerCycle}
      {onHitPointerDown}
      {onHitSelect}
    />
  {/each}
</g>
