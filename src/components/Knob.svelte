<script lang="ts">
  import {
    isFineDragField,
    knobNorm,
    KNOB_DRAG_PX,
    quantize,
    ROTATE_KNOB_DRAG_PX,
  } from "$lib/labels"
  import { ringControlColors } from "$lib/ring-colors"

  let {
    label,
    field,
    value,
    min,
    max,
    step,
    display,
    extraClass = "",
    accent,
    onchange,
  }: {
    label: string
    field: string
    value: number
    min: number
    max: number
    step: number
    display: string
    extraClass?: string
    /** Ring accent when editing a selected layer. */
    accent?: string
    onchange: (value: number) => void
  } = $props()

  let controlEl = $state<HTMLDivElement | null>(null)
  let dragging = $state(false)

  let drag: {
    startY: number
    startValue: number
    min: number
    max: number
    step: number
    fine: boolean
    pointerId: number
  } | null = null

  const t = $derived(knobNorm(value, min, max))
  const arc = $derived((t * 75).toFixed(2))
  const rotate = $derived(isFineDragField(field))
  const colors = $derived(
    accent
      ? ringControlColors(accent)
      : {
          track: "#2a313c",
          active: "#e6e8ec",
        },
  )

  function emit(next: number, bounds = { min, max, step }): void {
    onchange(quantize(next, bounds.min, bounds.max, bounds.step))
  }

  function onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return
    event.preventDefault()
    controlEl?.focus()
    controlEl?.setPointerCapture(event.pointerId)
    dragging = true
    drag = {
      startY: event.clientY,
      startValue: value,
      min,
      max,
      step,
      fine: event.shiftKey,
      pointerId: event.pointerId,
    }
  }

  function onPointerMove(event: PointerEvent): void {
    if (!drag) return
    const span = Math.max(1e-9, drag.max - drag.min)
    const basePx = rotate ? ROTATE_KNOB_DRAG_PX : KNOB_DRAG_PX
    const sensitivity = (drag.fine || event.shiftKey ? basePx * 2.5 : basePx) / span
    emit(drag.startValue + (drag.startY - event.clientY) / sensitivity, drag)
  }

  function endDrag(): void {
    if (!drag) return
    const pointerId = drag.pointerId
    drag = null
    dragging = false
    try {
      controlEl?.releasePointerCapture(pointerId)
    } catch {
      /* already released */
    }
    emit(value)
  }

  function onWheel(event: WheelEvent): void {
    event.preventDefault()
    const dir = event.deltaY < 0 ? 1 : -1
    const steps = event.shiftKey ? 1 : Math.max(1, Math.round(Math.abs(event.deltaY) / 40))
    emit(value + dir * step * steps)
  }

  function onKeydown(event: KeyboardEvent): void {
    const coarse = event.shiftKey ? step * 10 : step
    if (event.key === "ArrowUp" || event.key === "ArrowRight") {
      event.preventDefault()
      emit(value + coarse)
    } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
      event.preventDefault()
      emit(value - coarse)
    } else if (event.key === "Home") {
      event.preventDefault()
      emit(min)
    } else if (event.key === "End") {
      event.preventDefault()
      emit(max)
    }
  }
</script>

<div
  class={["knob-control", extraClass, dragging && "dragging", accent && "ring-scoped"]}
  data-field={field}
  data-min={min}
  data-max={max}
  data-step={step}
  data-value={value}
  style:--knob-accent={accent}
  tabindex="0"
  role="slider"
  aria-label={label}
  aria-valuemin={min}
  aria-valuemax={max}
  aria-valuenow={value}
  aria-valuetext={display}
  bind:this={controlEl}
  onpointerdown={onPointerDown}
  onpointermove={onPointerMove}
  onpointerup={endDrag}
  onpointercancel={endDrag}
  onwheel={onWheel}
  onkeydown={onKeydown}
>
  <div class="knob-shell">
    <svg class="knob-meter" viewBox="0 0 56 56" aria-hidden="true">
      <circle
        class="knob-meter-track"
        cx="28"
        cy="28"
        r="24"
        pathLength="100"
        stroke={colors.track}
      />
      <circle
        class="knob-meter-value"
        cx="28"
        cy="28"
        r="24"
        pathLength="100"
        stroke={colors.active}
        stroke-dasharray="{arc} 100"
      />
    </svg>
    <output class="knob-value" data-output-for={field}>{display}</output>
  </div>
  <span class="knob-label">{label}</span>
</div>

<style>
  .knob-control {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 72px;
    user-select: none;
    touch-action: none;
    outline: none;
    cursor: ns-resize;
  }
  .knob-control.over-constrained .knob-value {
    color: #d7c27a !important;
  }
  .knob-shell {
    position: relative;
    width: 72px;
    height: 72px;
    display: grid;
    place-items: center;
  }
  .knob-meter {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .knob-meter-track,
  .knob-meter-value {
    fill: none;
    stroke-width: var(--dial-stroke-width, 7);
    stroke-linecap: butt;
    transform: rotate(135deg);
    transform-origin: 28px 28px;
  }
  .knob-meter-track {
    stroke-dasharray: 75 25;
    opacity: 0.95;
  }
  .knob-meter-value {
    transition: stroke 90ms ease, filter 90ms ease;
  }
  .knob-label {
    margin-top: -4px;
    font-size: 8px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    font-weight: 600;
    line-height: 1.15;
    text-align: center;
    pointer-events: none;
    color: var(--muted);
  }
  .knob-value {
    position: relative;
    z-index: 1;
    font-family: var(--font-mono);
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    font-weight: 500;
    color: var(--text);
    min-height: 1.15em;
    max-width: 46px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: center;
    pointer-events: none;
  }
  .knob-control.ring-scoped .knob-label,
  .knob-control.ring-scoped .knob-value {
    color: var(--knob-accent);
  }
  .knob-control.dragging .knob-meter-value {
    filter: drop-shadow(0 0 4px color-mix(in srgb, var(--knob-accent, var(--accent)) 40%, transparent));
  }
  .knob-control:focus-visible .knob-meter-value {
    filter: drop-shadow(0 0 3px color-mix(in srgb, var(--knob-accent, var(--text)) 28%, transparent));
  }
</style>
