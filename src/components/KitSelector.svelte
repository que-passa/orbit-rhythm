<script lang="ts">
  import { adjacentKitId, kitById } from "$lib/kits"
  import { getProject } from "$lib/project.svelte"

  const project = getProject()

  const kit = $derived(kitById(project.state.kitId))

  function step(delta: -1 | 1): void {
    project.setKit(adjacentKitId(project.state.kitId, delta))
  }
</script>

<div class="kit-selector">
  <div class="kit-selector-main">
    <span class="kit-selector-name">{kit.label}</span>
    <div class="kit-selector-nav">
      <button
        type="button"
        class="btn-quiet add-ring kit-selector-btn"
        aria-label="Previous kit"
        onclick={() => step(-1)}
      >
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <polygon points="3,6 9,2 9,10" />
        </svg>
      </button>
      <button
        type="button"
        class="btn-quiet add-ring kit-selector-btn"
        aria-label="Next kit"
        onclick={() => step(1)}
      >
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <polygon points="9,6 3,2 3,10" />
        </svg>
      </button>
    </div>
  </div>
</div>
