<script lang="ts">
  import Icon from "./Icon.svelte"
  import Knob from "./Knob.svelte"
  import {
    canUndoMutate,
    canUndoMutateAll,
    densityTarget,
    isDensityOverConstrained,
  } from "$lib/generator"
  import {
    densityLabel,
    grooveAmountLabel,
    rotationLabel,
    ROTATION_STEP,
    SWING_STEP,
    swingLabel,
    toGrooveAmount,
  } from "$lib/labels"
  import { getProject } from "$lib/project.svelte"
  import { ringAccent } from "$lib/ring-colors"

  const project = getProject()

  const ring = $derived(project.selectedRing())
  const ringIndex = $derived(project.selectedRingIndex())
  const accent = $derived(ringIndex >= 0 ? ringAccent(ringIndex) : undefined)
  const macros = $derived(project.state.macros)
  const rings = $derived(project.state.rings)
  const overConstrained = $derived(ring ? isDensityOverConstrained(ring) : false)

  const ringUnpinned = $derived(ring ? ring.hits.filter((hit) => !hit.pinned).length : 0)
  const ringCanMutate = $derived(Boolean(ring && ring.variation > 0 && ringUnpinned > 0))
  const ringCanUndo = $derived(Boolean(ring && canUndoMutate(ring)))

  const globalUnpinned = $derived(
    rings.reduce((total, current) => total + current.hits.filter((hit) => !hit.pinned).length, 0),
  )
  const globalCanMutate = $derived(macros.variation > 0 && globalUnpinned > 0)
  const globalCanUndo = $derived(canUndoMutateAll(rings))
</script>

<div class="control-bar">
  <div class="knob-grid-wrap">
    <div class="knob-grid">
      {#if ring}
        <Knob
          label="Density"
          field="density"
          value={ring.density}
          min={0}
          max={ring.resolution}
          step={1}
          display={densityLabel(ring)}
          extraClass={overConstrained ? "over-constrained" : ""}
          {accent}
          onchange={project.applyRingDensity}
        />
        <Knob
          label="Groove"
          field="distribution"
          value={toGrooveAmount(ring.distribution)}
          min={0}
          max={1}
          step={0.01}
          display={grooveAmountLabel(ring.distribution)}
          {accent}
          onchange={project.applyRingDistribution}
        />
        <Knob
          label="Swing"
          field="swing"
          value={ring.swing}
          min={-1}
          max={1}
          step={SWING_STEP}
          display={swingLabel(ring.swing)}
          {accent}
          onchange={project.applyRingSwing}
        />
        <Knob
          label="Rotate"
          field="rotation"
          value={ring.rotation}
          min={0}
          max={1}
          step={ROTATION_STEP}
          display={rotationLabel(ring.rotation)}
          {accent}
          onchange={project.applyRingRotation}
        />
      {:else}
        <Knob
          label="Busy"
          field="global-intensity"
          value={macros.intensity}
          min={0.05}
          max={1}
          step={0.01}
          display={`${Math.round(macros.intensity * 100)}%`}
          onchange={project.applyGlobalIntensity}
        />
        <Knob
          label="Groove"
          field="global-distribution"
          value={toGrooveAmount(macros.distribution)}
          min={0}
          max={1}
          step={0.01}
          display={grooveAmountLabel(macros.distribution)}
          onchange={project.applyGlobalDistribution}
        />
        <Knob
          label="Swing"
          field="global-swing"
          value={macros.swing}
          min={-1}
          max={1}
          step={SWING_STEP}
          display={swingLabel(macros.swing)}
          onchange={project.applyGlobalSwing}
        />
        <Knob
          label="Rotate"
          field="global-rotation"
          value={macros.rotation}
          min={0}
          max={1}
          step={ROTATION_STEP}
          display={rotationLabel(macros.rotation)}
          onchange={project.applyGlobalRotation}
        />
      {/if}
      <div class="vary-module">
        {#if ring}
          <Knob
            label="Vary"
            field="variation"
            value={ring.variation}
            min={0}
            max={1}
            step={0.01}
            display={`${Math.round(ring.variation * 100)}%`}
            {accent}
            onchange={project.applyRingVariation}
          />
        {:else}
          <Knob
            label="Vary"
            field="global-variation"
            value={macros.variation}
            min={0}
            max={1}
            step={0.01}
            display={`${Math.round(macros.variation * 100)}%`}
            onchange={project.applyGlobalVariation}
          />
        {/if}
        <div class="vary-actions">
          <button
            type="button"
            class="btn-icon vary-action"
            disabled={ring ? !ringCanMutate : !globalCanMutate}
            aria-label={ring ? "Vary selected ring" : "Vary all rings"}
            onclick={() => (ring ? project.mutateSelectedRing() : project.mutateAll())}
          >
            <Icon name="dice" />
          </button>
          <button
            type="button"
            class="btn-icon vary-action"
            disabled={ring ? !ringCanUndo : !globalCanUndo}
            aria-label={ring ? "Reset variation on selected ring" : "Reset variation on all rings"}
            onclick={() => (ring ? project.undoMutateSelectedRing() : project.undoMutateAll())}
          >
            <Icon name="refresh" />
          </button>
        </div>
      </div>
    </div>
  </div>
  <div
    class="constraint-badge constraint-badge-floating"
    class:is-visible={Boolean(ring && overConstrained)}
    role={ring && overConstrained ? "status" : undefined}
    aria-hidden={!(ring && overConstrained)}
  >
    {#if ring && overConstrained}
      Pinned exceed Density — keeping {ring.hits.length} (requested {densityTarget(ring)}).
    {/if}
  </div>
</div>
