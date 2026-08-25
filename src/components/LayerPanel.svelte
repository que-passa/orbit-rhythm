<script lang="ts">
  import AddRingSelect from "./AddRingSelect.svelte"
  import { ringHasAuthoredData } from "$lib/labels"
  import { getProject } from "$lib/project.svelte"
  import { ringAccent } from "$lib/ring-colors"

  const project = getProject()

  const rings = $derived(project.state.rings)
  const selectedRingId = $derived(project.state.selectedRingId)
  const selectedRing = $derived(project.selectedRing())
  const removeDisabled = $derived(!selectedRingId || rings.length <= 1)
  const removeWarnsDataLoss = $derived(selectedRing ? ringHasAuthoredData(selectedRing) : false)

  let removePending = $state(false)

  $effect(() => {
    selectedRingId
    removePending = false
  })

  function onRemoveClick(): void {
    if (removeDisabled || !selectedRingId) return

    if (!removePending) {
      removePending = true
      return
    }

    project.removeSelectedRing()
    removePending = false
  }
</script>

<div class="layer-panel">
  <div class="layer-cols">
    {#each rings as ring, index (ring.id)}
      {@const selected = ring.id === selectedRingId}
      {@const accent = ringAccent(index)}
      <div class="layer-col" class:selected={selected} style:--ring-accent={accent}>
        <button
          type="button"
          class={["ring-slot", selected && "selected", ring.muted && "is-muted"]}
          data-select-ring={ring.id}
          aria-pressed={selected}
          aria-label={`Select ${ring.name}`}
          onclick={() => project.toggleSelectRing(ring.id)}
        >
          {ring.name}
        </button>
        <button
          type="button"
          class={["mute-tab", ring.muted && "active"]}
          data-toggle-mute={ring.id}
          aria-pressed={ring.muted}
          aria-label={`${ring.muted ? "Unmute" : "Mute"} ${ring.name}`}
          onclick={() => project.toggleMute(ring.id)}
        >
          MUTE
        </button>
      </div>
    {/each}
    <div class="layer-col layer-col-add">
      <AddRingSelect />
      <button
        type="button"
        class={["btn-quiet", "add-ring", removePending && "is-pending"]}
        disabled={removeDisabled}
        aria-label={removePending
          ? removeWarnsDataLoss
            ? "Confirm remove ring and discard authored hits"
            : "Confirm remove selected ring"
          : "Remove selected ring"}
        title={removePending && removeWarnsDataLoss
          ? "This ring has pinned or manual hits that will be lost."
          : undefined}
        onclick={onRemoveClick}
      >
        {removePending ? "SURE?" : "REMOVE"}
      </button>
    </div>
  </div>
</div>
