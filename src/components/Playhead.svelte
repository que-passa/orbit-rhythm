<script lang="ts">
  import type { Attachment } from "svelte/attachments"

  let {
    playheadEl = $bindable(null as SVGPathElement | null),
    running = false,
  }: {
    playheadEl?: SVGPathElement | null
    running?: boolean
  } = $props()

  // `d` is owned by OrbitStage rAF via setAttribute — omit from template so class updates never reset it
  const capturePlayhead: Attachment<SVGPathElement> = (node) => {
    playheadEl = node
    return () => {
      if (playheadEl === node) playheadEl = null
    }
  }
</script>

<path id="playhead" class="playhead" class:running {@attach capturePlayhead} />
