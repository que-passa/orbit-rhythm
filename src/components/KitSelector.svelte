<script lang="ts">
  import Icon from "./Icon.svelte"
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
        class="btn-icon kit-selector-btn"
        aria-label="Previous kit"
        onclick={() => step(-1)}
      >
        <Icon name="chevron-left" />
      </button>
      <button
        type="button"
        class="btn-icon kit-selector-btn"
        aria-label="Next kit"
        onclick={() => step(1)}
      >
        <Icon name="chevron-right" />
      </button>
    </div>
  </div>
</div>
