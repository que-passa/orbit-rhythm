<script lang="ts">
  import BpmControl from "./BpmControl.svelte"
  import FieldSelect from "./FieldSelect.svelte"
  import FieldToggle from "./FieldToggle.svelte"
  import KitSelector from "./KitSelector.svelte"
  import { getProject } from "$lib/project.svelte"
  import {
    BARS_OPTIONS,
    BEATS_PER_BAR_OPTIONS,
    SUBDIVISION_OPTIONS,
    barsLabel,
    effectiveSubdivision,
    effectiveTriplet,
    meterLabel,
    subdivisionLabel,
    tripletAllowed,
  } from "$lib/meter"
  import { ringAccent } from "$lib/ring-colors"

  const project = getProject()

  const ring = $derived(project.selectedRing())
  const ringIndex = $derived(project.selectedRingIndex())
  const frame = $derived(project.meterFrame())
  const accent = $derived(ringIndex >= 0 ? ringAccent(ringIndex) : undefined)

  const meterOptions = $derived(
    ring
      ? [
          { value: "inherit", label: `Follow (${meterLabel(frame.beatsPerBar)})` },
          ...BEATS_PER_BAR_OPTIONS.map((beats) => ({
            value: String(beats),
            label: meterLabel(beats),
          })),
        ]
      : BEATS_PER_BAR_OPTIONS.map((beats) => ({
          value: String(beats),
          label: meterLabel(beats),
        })),
  )

  const subOptions = $derived(
    ring
      ? [
          {
            value: "inherit",
            label: `Follow (${subdivisionLabel(frame.subdivision)})`,
          },
          ...SUBDIVISION_OPTIONS.map((sub) => ({
            value: String(sub),
            label: subdivisionLabel(sub),
          })),
        ]
      : SUBDIVISION_OPTIONS.map((sub) => ({
          value: String(sub),
          label: subdivisionLabel(sub),
        })),
  )

  const barsOptions = BARS_OPTIONS.map((bars) => ({
    value: String(bars),
    label: barsLabel(bars),
  }))

  const meterValue = $derived(
    ring
      ? ring.beatsPerBar === null
        ? "inherit"
        : String(ring.beatsPerBar)
      : String(frame.beatsPerBar),
  )

  const subValue = $derived(
    ring
      ? ring.subdivision === null
        ? "inherit"
        : String(ring.subdivision)
      : String(frame.subdivision),
  )

  const activeSubdivision = $derived(
    ring ? effectiveSubdivision(ring, frame) : frame.subdivision,
  )

  const tripletEnabled = $derived(
    ring ? effectiveTriplet(ring, frame) : frame.triplet,
  )

  const tripletDisabled = $derived(!tripletAllowed(activeSubdivision))

  const meterDisplay = $derived(
    meterValue === "inherit" ? meterLabel(frame.beatsPerBar) : meterLabel(Number(meterValue)),
  )

  const subDisplay = $derived(
    subValue === "inherit"
      ? subdivisionLabel(frame.subdivision)
      : subdivisionLabel(Number(subValue) as (typeof SUBDIVISION_OPTIONS)[number]),
  )
</script>

<div class="top-cycle">
  <div class="top-cycle-time">
    <BpmControl />
    <FieldSelect
      label="Bars"
      field="bars"
      variant="stack"
      value={String(project.state.bars)}
      display={String(project.state.bars)}
      options={barsOptions}
      onchange={(value) => project.setMeterFrame("bars", value)}
    />
    <KitSelector />
  </div>
  <div class="top-cycle-grid">
    <FieldSelect
      label="Meter"
      field="beatsPerBar"
      variant="stack"
      value={meterValue}
      display={meterDisplay}
      options={meterOptions}
      {accent}
      ringScoped={Boolean(ring)}
      onchange={(value) => project.setTopMeterField("beatsPerBar", value)}
    />
    <FieldSelect
      label="Sub"
      field="subdivision"
      variant="stack"
      value={subValue}
      display={subDisplay}
      options={subOptions}
      {accent}
      ringScoped={Boolean(ring)}
      onchange={(value) => project.setTopMeterField("subdivision", value)}
    />
    <FieldToggle
      label="Trip"
      field="triplet"
      pressed={tripletEnabled}
      display={tripletEnabled ? "On" : "Off"}
      disabled={tripletDisabled}
      {accent}
      ringScoped={Boolean(ring)}
      ontoggle={() => project.toggleTopTriplet()}
    />
  </div>
</div>
