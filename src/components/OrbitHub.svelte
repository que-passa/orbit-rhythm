<script lang="ts">
  import type { Attachment } from "svelte/attachments"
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
      <svg viewBox="0 0 14 14" aria-hidden="true">
        <rect x="2.5" y="2.5" width="3.2" height="9" rx="0.6" fill="currentColor" />
        <rect x="8.3" y="2.5" width="3.2" height="9" rx="0.6" fill="currentColor" />
      </svg>
    {:else}
      <svg viewBox="0 0 14 14" aria-hidden="true">
        <path d="M4 2.4v9.2l8-4.6z" fill="currentColor" />
      </svg>
    {/if}
  </span>
</button>
