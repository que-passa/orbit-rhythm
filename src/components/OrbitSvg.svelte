<script lang="ts">
  import Playhead from "./Playhead.svelte"
  import RingGroup from "./RingGroup.svelte"
  import { ringPaintOrder } from "$lib/geometry"
  import type { MeterFrame } from "$lib/meter"
  import type { Ring } from "$lib/types"

  let {
    rings,
    selectedRingId,
    selectedHitId,
    meterFrame,
    playing = false,
    playheadEl = $bindable(null as SVGPathElement | null),
    svgEl = $bindable(null as SVGSVGElement | null),
    onpointerdown,
    onHitPointerDown,
    onHitSelect,
  }: {
    rings: Ring[]
    selectedRingId: string | null
    selectedHitId: string | null
    meterFrame: MeterFrame
    playing?: boolean
    playheadEl?: SVGPathElement | null
    svgEl?: SVGSVGElement | null
    onpointerdown: (event: PointerEvent) => void
    onHitPointerDown: (ringId: string, hitId: string, event: PointerEvent) => void
    onHitSelect: (ringId: string, hitId: string) => void
  } = $props()

  const ringCount = $derived(rings.length)
  const paintOrder = $derived(ringPaintOrder(rings))
</script>

<svg
  id="orbit-svg"
  bind:this={svgEl}
  viewBox="0 0 600 600"
  role="img"
  aria-label="Circular rhythm instrument"
  {onpointerdown}
>
  <defs>
    <pattern
      id="chance75"
      width="6"
      height="6"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"
    >
      <rect width="6" height="6" class="pattern-base" />
      <rect width="4" height="6" class="pattern-ink" />
    </pattern>
    <pattern
      id="chance50"
      width="7"
      height="7"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"
    >
      <rect width="7" height="7" class="pattern-base" />
      <rect width="3.5" height="7" class="pattern-ink" />
    </pattern>
    <pattern
      id="chance25"
      width="9"
      height="9"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"
    >
      <rect width="9" height="9" class="pattern-base" />
      <rect width="2.2" height="9" class="pattern-ink" />
    </pattern>
  </defs>

  {#each paintOrder as item (item.ring.id)}
    <RingGroup
      ring={item.ring}
      index={item.index}
      layoutIndex={item.layoutIndex}
      {ringCount}
      {selectedRingId}
      {selectedHitId}
      {meterFrame}
      {onHitPointerDown}
      {onHitSelect}
    />
  {/each}

  <Playhead bind:playheadEl running={playing} />
</svg>
