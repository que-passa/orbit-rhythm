<script lang="ts">
  import AddRingSelect from "./AddRingSelect.svelte"
  import Icon from "./Icon.svelte"
  import { ringPaintOrder } from "$lib/geometry"
  import { ringHasAuthoredData } from "$lib/labels"
  import { getProject } from "$lib/project.svelte"
  import { ringAccent } from "$lib/ring-colors"

  const project = getProject()

  const rings = $derived(project.state.rings)
  const tabOrder = $derived(ringPaintOrder(rings))
  const selectedRingId = $derived(project.state.selectedRingId)
  const selectedRing = $derived(project.selectedRing())
  const objectSelected = $derived(!selectedRingId)
  const removeDisabled = $derived(!selectedRingId || rings.length <= 1)
  const removeWarnsDataLoss = $derived(selectedRing ? ringHasAuthoredData(selectedRing) : false)

  const removePending = $derived(Boolean(selectedRingId && project.removeArmedId === selectedRingId))
</script>

{#snippet tabFace()}
  <svg class="layer-tab-ring" viewBox="0 0 56 56" aria-hidden="true">
    <circle class="layer-tab-fill" cx="28" cy="28" r="20.5" />
    <circle class="layer-tab-ring-stroke" cx="28" cy="28" r="24" />
  </svg>
{/snippet}

<nav class="layer-panel" aria-label="Layers">
  <div class="layer-upper">
    <div class="layer-add">
      <AddRingSelect />
    </div>
    <div class="layer-stack">
      {#each tabOrder as item (item.ring.id)}
        {@const ring = item.ring}
        {@const selected = ring.id === selectedRingId}
        {@const accent = ringAccent(item.index)}
        <div
          class="layer-row"
          class:selected={selected}
          style:--ring-accent={accent}
          style:--tab-stroke={accent}
        >
          <button
            type="button"
            class={["layer-tab", selected && "selected", ring.muted && "is-muted"]}
            data-select-ring={ring.id}
            aria-pressed={selected}
            aria-current={selected ? "true" : undefined}
            aria-label={selected
              ? `${ring.name}, selected. Click to return to all`
              : `Select ${ring.name}`}
            onclick={() => project.toggleSelectRing(ring.id)}
          >
            {@render tabFace()}
            <span class="layer-tab-label">{ring.name}</span>
          </button>
          <div class="layer-row-actions">
            <button
              type="button"
              class={["btn-icon", "mute-tab", ring.muted && "active"]}
              data-toggle-mute={ring.id}
              aria-pressed={ring.muted}
              aria-label={`${ring.muted ? "Unmute" : "Mute"} ${ring.name}`}
              onclick={() => project.toggleMute(ring.id)}
            >
              <Icon name="speaker-slash" />
            </button>
            {#if selected}
              <button
                type="button"
                class={["btn-icon", "remove-tab", removePending && "is-pending"]}
                disabled={removeDisabled}
                aria-label={removePending
                  ? removeWarnsDataLoss
                    ? "Confirm remove ring and discard authored hits"
                    : "Confirm remove selected ring"
                  : "Remove selected ring"}
                title={removePending && removeWarnsDataLoss
                  ? "This ring has pinned or manual hits that will be lost."
                  : undefined}
                onclick={() => project.requestRemoveSelectedRing()}
              >
                {#if removePending}
                  SURE?
                {:else}
                  <Icon name="trash" />
                {/if}
              </button>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  </div>
  <div class="layer-dock">
    <div class="layer-row" class:selected={objectSelected}>
      <button
        type="button"
        class={["layer-tab", objectSelected && "selected"]}
        aria-pressed={objectSelected}
        aria-current={objectSelected ? "true" : undefined}
        aria-label={objectSelected ? "All, selected" : "Select all layers"}
        onclick={() => project.clearSelection()}
      >
        {@render tabFace()}
        <span class="layer-tab-label">All</span>
      </button>
    </div>
  </div>
</nav>

<style>
  .layer-panel {
    grid-area: rail;
    display: grid;
    grid-template-rows: minmax(0, 1fr) var(--control-dock-height);
    justify-items: start;
    width: var(--layer-rail-width);
    min-width: var(--layer-rail-width);
    height: 100%;
    padding: 8px 0 0 var(--chrome-left-inset);
    overflow: visible;
    z-index: 4;
    --tab-stroke: var(--text);
  }
  .layer-upper {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    min-height: 0;
    padding-bottom: calc(var(--layer-tab-gap) - var(--control-bar-pad-top));
    overflow: visible;
  }
  .layer-add {
    position: relative;
    width: var(--layer-tab-size);
    display: flex;
    justify-content: center;
    margin-bottom: var(--layer-tab-gap);
    overflow: visible;
  }
  .layer-add :global(.add-ring-select) {
    position: relative;
    width: 100%;
  }
  .layer-add :global(.add-ring-trigger) {
    width: 100%;
    min-width: 0;
    min-height: 34px;
    padding: 0;
    display: grid;
    place-items: center;
  }
  .layer-add :global(.add-ring-trigger svg) {
    width: 22px;
    height: 22px;
  }
  .layer-add :global(.add-ring-select.is-open .add-ring-trigger) {
    color: var(--text);
  }
  .layer-add :global(.add-ring-menu) {
    top: 0;
    bottom: auto;
    left: calc(100% + 8px);
    right: auto;
    min-width: 8rem;
  }
  .layer-stack {
    display: flex;
    flex-direction: column-reverse;
    align-items: center;
    gap: var(--layer-tab-gap);
    width: var(--layer-tab-size);
  }
  .layer-dock {
    box-sizing: border-box;
    height: var(--control-dock-height);
    min-height: var(--control-dock-height);
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding-top: calc(
      var(--control-bar-pad-top) + (var(--knob-shell-size) - var(--layer-tab-size)) / 2
    );
    overflow: visible;
  }
  .layer-row {
    position: relative;
    width: var(--layer-tab-size);
    display: flex;
    justify-content: center;
    align-items: center;
    overflow: visible;
  }
  .layer-tab {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--layer-tab-size);
    height: var(--layer-tab-size);
    min-height: var(--layer-tab-size);
    padding: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    letter-spacing: 0.1em;
    font-weight: 600;
    text-transform: uppercase;
    transition: color 120ms ease;
  }
  .layer-tab:hover,
  .layer-tab:focus-visible,
  .layer-tab:active {
    background: transparent;
    border: none;
    color: var(--text);
  }
  .layer-tab:focus-visible {
    outline: 2px solid color-mix(in srgb, var(--tab-stroke, var(--accent)) 55%, transparent);
    outline-offset: 3px;
  }
  .layer-tab.selected,
  .layer-tab.selected:hover,
  .layer-tab.selected:focus-visible {
    color: var(--tab-stroke, var(--text));
  }
  .layer-tab.is-muted {
    opacity: 0.55;
  }
  .layer-tab-ring {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .layer-tab-fill {
    fill: color-mix(in srgb, var(--tab-stroke, var(--text)) 8%, #0c0e12);
    stroke: none;
    transition: opacity 120ms ease;
  }
  .layer-tab.selected .layer-tab-fill {
    opacity: 0;
  }
  .layer-tab-ring-stroke {
    fill: none;
    stroke: var(--tab-stroke, var(--text));
    stroke-width: var(--dial-stroke-width, 7);
    opacity: 0;
    transform-box: fill-box;
    transform-origin: center;
    transform: scale(0.72);
    transition:
      transform 200ms cubic-bezier(0.22, 1, 0.36, 1),
      opacity 80ms linear;
  }
  .layer-tab.selected .layer-tab-ring-stroke {
    opacity: 1;
    transform: scale(1);
  }
  @media (prefers-reduced-motion: reduce) {
    .layer-tab,
    .layer-tab-fill,
    .layer-tab-ring-stroke {
      transition: none;
    }
    .layer-tab-ring-stroke {
      transform: none;
    }
  }
  .layer-tab-label {
    position: relative;
    z-index: 1;
    max-width: calc(var(--layer-tab-size) * 0.7);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 11px;
    line-height: 1.1;
    text-align: center;
    pointer-events: none;
  }
  .layer-row-actions {
    position: absolute;
    left: 100%;
    top: 50%;
    translate: 0 -50%;
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 0;
    pointer-events: auto;
    z-index: 1;
  }
  .mute-tab {
    width: 28px;
    min-width: 28px;
    min-height: 28px;
    padding: 0;
    display: grid;
    place-items: center;
    color: #3a424e;
    transition: color 120ms ease, filter 120ms ease;
  }
  .mute-tab :global(svg) {
    width: 18px;
    height: 18px;
  }
  .mute-tab:focus-visible,
  .remove-tab:focus-visible {
    outline: 2px solid color-mix(in srgb, var(--tab-stroke, var(--accent)) 55%, transparent);
    outline-offset: 2px;
  }
  .mute-tab:hover:not(.active),
  .mute-tab:focus-visible:not(.active) {
    color: #8b95a3;
  }
  .mute-tab.active:hover,
  .mute-tab.active:focus-visible {
    color: #ff7070;
  }
  .mute-tab.active {
    color: #f05252;
    filter: drop-shadow(0 0 5px rgba(240, 82, 82, 0.7));
  }
  .remove-tab {
    width: 28px;
    min-width: 28px;
    min-height: 28px;
    padding: 0;
    display: grid;
    place-items: center;
    color: #3a424e;
    letter-spacing: 0.1em;
    font-weight: 600;
    white-space: nowrap;
  }
  .remove-tab:hover:not(:disabled):not(.is-pending),
  .remove-tab:focus-visible:not(:disabled):not(.is-pending) {
    color: #8b95a3;
  }
  .remove-tab :global(svg) {
    width: 18px;
    height: 18px;
  }
  .remove-tab.is-pending {
    width: auto;
    min-width: 28px;
    padding: 2px 6px;
    color: #f05252;
  }
  .remove-tab.is-pending:hover:not(:disabled),
  .remove-tab.is-pending:focus-visible:not(:disabled) {
    color: #ff7070;
  }
</style>
