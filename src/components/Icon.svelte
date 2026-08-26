<script module>
  let slashMaskSeq = 0
</script>

<script lang="ts">
  let {
    name,
  }: {
    name:
    | "plus"
    | "speaker-slash"
    | "trash"
    | "dice"
    | "refresh"
    | "play"
    | "pause"
    | "chevron-left"
    | "chevron-right"
  } = $props()

  const slashMaskId = `speaker-slash-cut-${slashMaskSeq++}`
</script>

<svg class="icon" viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
  {#if name === "plus"}
    <rect x="7" y="2.6" width="2" height="10.8" rx="0.55" />
    <rect x="2.6" y="7" width="10.8" height="2" rx="0.55" />
  {:else if name === "trash"}
    <path
      d="M6.15 4.7V3.2A1.05 1.05 0 0 1 7.2 2.15h1.6A1.05 1.05 0 0 1 9.85 3.2V4.7"
      fill="none"
      stroke="currentColor"
      stroke-width="1.45"
      stroke-linecap="round"
      style="fill: none"
    />
    <path
      d="M3.15 4.7h9.7"
      fill="none"
      stroke="currentColor"
      stroke-width="1.55"
      stroke-linecap="round"
      style="fill: none"
    />
    <path
      d="M4.55 4.7l.78 8.05A1.2 1.2 0 0 0 6.52 14h2.96a1.2 1.2 0 0 0 1.19-1.25L11.45 4.7"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linejoin="round"
      style="fill: none"
    />
    <path
      d="M6.55 6.95v4.35M9.45 6.95v4.35"
      fill="none"
      stroke="currentColor"
      stroke-width="1.35"
      stroke-linecap="round"
      style="fill: none"
    />
  {:else if name === "speaker-slash"}
    <mask
      id={slashMaskId}
      maskUnits="userSpaceOnUse"
      x="0"
      y="0"
      width="16"
      height="16"
    >
      <rect width="16" height="16" fill="#fff" style="fill: #fff" />
      <line
        x1="2.7"
        y1="1.7"
        x2="14.55"
        y2="13.55"
        fill="none"
        stroke="#000"
        stroke-width="5.1"
        stroke-linecap="round"
        style="fill: none; stroke: #000; stroke-width: 5.1"
      />
    </mask>
    <path
      mask="url(#{slashMaskId})"
      d="M3.55 5.15h3.55L14.35 0.7v14.6L7.1 10.85H3.55A1.3 1.3 0 0 1 2.25 9.55V6.45A1.3 1.3 0 0 1 3.55 5.15z"
    />
    <line
      x1="2.7"
      y1="1.7"
      x2="14.55"
      y2="13.55"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
    />
  {:else if name === "dice"}
    <rect
      x="2.45"
      y="2.45"
      width="11.1"
      height="11.1"
      rx="2.2"
      fill="none"
      stroke="currentColor"
      stroke-width="1.45"
    />
    <circle cx="5.55" cy="5.55" r="1.05" />
    <circle cx="10.45" cy="5.55" r="1.05" />
    <circle cx="8" cy="8" r="1.05" />
    <circle cx="5.55" cy="10.45" r="1.05" />
    <circle cx="10.45" cy="10.45" r="1.05" />
  {:else if name === "refresh"}
    <path
      d="M12.55 5.15A5.1 5.1 0 1 0 13.2 8.7"
      fill="none"
      stroke="currentColor"
      stroke-width="1.55"
      stroke-linecap="round"
    />
    <path d="M11.85 2.4 14.7 5.35 11.05 6.15Z" />
  {:else if name === "play"}
    <path d="M4.55 2.85v10.3l9-5.15z" />
  {:else if name === "pause"}
    <rect x="3.15" y="2.85" width="3.45" height="10.3" rx="0.65" />
    <rect x="9.4" y="2.85" width="3.45" height="10.3" rx="0.65" />
  {:else if name === "chevron-left"}
    <polygon points="4.6,8 11.6,3.35 11.6,12.65" />
  {:else}
    <polygon points="11.4,8 4.4,3.35 4.4,12.65" />
  {/if}
</svg>

<style>
  .icon {
    display: block;
    flex-shrink: 0;
    fill: currentColor;
    pointer-events: none;
  }
</style>
