<script lang="ts">
  import type { Snippet } from "svelte"
  import BrandMark from "./BrandMark.svelte"
  import InspectorPane from "./InspectorPane.svelte"
  import KitSelector from "./KitSelector.svelte"
  import LayerPanel from "./LayerPanel.svelte"
  import SettingsMenu from "./SettingsMenu.svelte"
  import TopGlobals from "./TopGlobals.svelte"
  import { getProject } from "$lib/project.svelte"

  let { children }: { children?: Snippet } = $props()

  const project = getProject()
  const ringLevel = $derived(Boolean(project.state.selectedRingId))

  function onDevicePointerDown(event: PointerEvent): void {
    if (!project.state.selectedRingId && !project.state.selectedHitId) return

    const target = event.target
    if (!(target instanceof Element)) return

    if (
      target.closest(
        "#orbit-svg, .orbit-hub, .hit-target, .knob-shell, .field-select, .add-ring-select, button, input, select, textarea, label",
      )
    ) {
      return
    }

    project.clearSelection()
  }
</script>

<main
  class="device"
  class:nav-ring={ringLevel}
  class:nav-object={!ringLevel}
  onpointerdown={onDevicePointerDown}
>
  <BrandMark side="left" />
  <BrandMark side="right" />
  <TopGlobals />
  <div class="stage-area">
    <div class="orbit-wrap">
      <div class="orbit-stage">
        {@render children?.()}
      </div>
    </div>
  </div>
  <div class="control-dock">
    <KitSelector />
    <LayerPanel />
    <InspectorPane />
    <SettingsMenu />
  </div>
</main>
