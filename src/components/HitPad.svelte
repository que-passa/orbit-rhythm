<script lang="ts">
  import type { Attachment } from "svelte/attachments"
  import {
    annularSectorPath,
    chancePattern,
    hitCellPhases,
    hitPadBounds,
    hitPadGradientParams,
    hitPadVelocityLabelLayout,
    velocityPercentLabel,
  } from "$lib/geometry"
  import { registerFiredHitPad } from "$lib/hit-flash"
  import type { Hit, Ring } from "$lib/types"

  let {
    ring,
    hit,
    radius,
    laneHalf,
    accent,
    selected = false,
    beatsPerCycle = 4,
    onHitPointerDown,
    onHitSelect,
  }: {
    ring: Ring
    hit: Hit
    radius: number
    laneHalf: number
    accent: string
    selected?: boolean
    beatsPerCycle?: number
    onHitPointerDown: (ringId: string, hitId: string, event: PointerEvent) => void
    onHitSelect: (ringId: string, hitId: string) => void
  } = $props()

  const cell = $derived(1 / Math.max(1, ring.resolution))
  const phases = $derived(hitCellPhases(ring, hit, beatsPerCycle))
  const bounds = $derived(hitPadBounds(laneHalf, radius))
  const pathStart = $derived(phases.start + cell * 0.04)
  const pathEnd = $derived(phases.end - cell * 0.04)
  const path = $derived(
    annularSectorPath(bounds.inner, bounds.outer, pathStart, pathEnd),
  )
  const gradient = $derived(
    hitPadGradientParams(
      hit.id,
      hit.velocity,
      pathStart,
      pathEnd,
      bounds.inner,
      bounds.outer,
      accent,
    ),
  )
  const velocityLabel = $derived(velocityPercentLabel(hit.velocity))
  const labelLayout = $derived(
    hitPadVelocityLabelLayout(
      hit.id,
      velocityLabel,
      pathStart,
      pathEnd,
      bounds.inner,
      bounds.outer,
    ),
  )
  const pattern = $derived(chancePattern(hit.chance))
  const fill = $derived(hit.chance <= 0 ? "none" : `url(#${gradient.id})`)
  const showChance = $derived(hit.chance > 0 && hit.chance < 0.99)
  const ariaLabel = $derived(`${ring.name} hit, velocity ${velocityLabel}`)

  function handlePointerDown(event: PointerEvent): void {
    event.stopPropagation()
    onHitPointerDown(ring.id, hit.id, event)
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key !== "Enter" && event.key !== " ") return
    event.preventDefault()
    event.stopPropagation()
    onHitSelect(ring.id, hit.id)
  }

  const flashOnFire: Attachment<SVGPathElement> = (node) =>
    registerFiredHitPad(ring.id, hit.id, node)
</script>

<g
  class="hit-target"
  data-ring-id={ring.id}
  data-hit-id={hit.id}
  tabindex="0"
  role="button"
  aria-label={ariaLabel}
  onpointerdown={handlePointerDown}
  onkeydown={handleKeydown}
>
  <defs>
    <radialGradient
      id={gradient.id}
      gradientUnits="userSpaceOnUse"
      cx={gradient.cx}
      cy={gradient.cy}
      r={gradient.r}
    >
      <stop offset="0%" stop-color={gradient.colors.highlight} />
      <stop offset="62%" stop-color={gradient.colors.face} />
      <stop offset="100%" stop-color={gradient.colors.shade} />
    </radialGradient>
  </defs>
  <path
    class="hit"
    class:selected
    class:pinned={hit.pinned}
    class:disabled={!hit.enabled}
    d={path}
    fill={fill}
    {@attach flashOnFire}
  />
  {#if showChance}
    <path class="hit-chance" d={path} fill={`url(#${pattern})`} />
  {/if}
  <g class="hit-velocity">
    <defs>
      <mask
        id={labelLayout.maskId}
        maskUnits="userSpaceOnUse"
        x={labelLayout.x}
        y={labelLayout.y}
        width={labelLayout.pillW}
        height={labelLayout.pillH}
      >
        <rect
          x={labelLayout.x}
          y={labelLayout.y}
          width={labelLayout.pillW}
          height={labelLayout.pillH}
          rx={labelLayout.rx}
          fill="white"
        />
        <text
          class="hit-velocity-glyph"
          x={labelLayout.lightX}
          y={labelLayout.lightY}
          font-size={labelLayout.fontSize}
          text-anchor="middle"
          dominant-baseline="central"
          fill="black">{labelLayout.label}</text>
      </mask>
    </defs>
    <rect
      class="hit-velocity-pill"
      x={labelLayout.x}
      y={labelLayout.y}
      width={labelLayout.pillW}
      height={labelLayout.pillH}
      rx={labelLayout.rx}
      mask={`url(#${labelLayout.maskId})`}
    />
  </g>
</g>
