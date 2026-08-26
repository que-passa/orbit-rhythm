<script lang="ts">
  import type { Snippet } from "svelte"
  import BrandMark from "./BrandMark.svelte"
  import InspectorPane from "./InspectorPane.svelte"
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
        "#orbit-svg, .orbit-hub, .hit-target, .knob-shell, .field-select, .add-ring-select, .layer-panel, .settings-menu, button, input, select, textarea, label",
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
  <TopGlobals />
  <LayerPanel />
  <div class="device-main">
    <div class="stage-area">
      <BrandMark />
      <div class="orbit-wrap">
        <div class="orbit-stage">
          {@render children?.()}
        </div>
      </div>
    </div>
    <div class="control-dock">
      <InspectorPane />
    </div>
    <SettingsMenu />
  </div>
</main>
