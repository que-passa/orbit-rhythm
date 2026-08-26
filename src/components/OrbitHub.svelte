<script lang="ts">
  import type { Attachment } from "svelte/attachments"
  import Icon from "./Icon.svelte"
  import { getProject } from "$lib/project.svelte"

  let {
    hubEl = $bindable(null as HTMLButtonElement | null),
  }: {
    hubEl?: HTMLButtonElement | null
  } = $props()

  const project = getProject()

  const captureHub: Attachment<HTMLButtonElement> = (node) => {
    hubEl = node
    return () => {
      if (hubEl === node) hubEl = null
    }
  }

  function onToggle(): void {
    void project.togglePlayback()
  }
</script>

<button
  type="button"
  class="orbit-hub"
  class:running={project.playing}
  aria-label={project.playing ? "Stop" : "Play"}
  aria-pressed={project.playing}
  onclick={onToggle}
  {@attach captureHub}
>
  <span class="hub-rim" aria-hidden="true"></span>
  <span class="hub-face">
    {#if project.playing}
      <Icon name="pause" />
    {:else}
      <Icon name="play" />
    {/if}
  </span>
</button>
