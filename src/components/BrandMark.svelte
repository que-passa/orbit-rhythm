<script lang="ts">
  let { side }: { side: "left" | "right" } = $props()
</script>

<div class="brand brand-edge" class:brand-edge--left={side === "left"} class:brand-edge--right={side === "right"}>
  <span class="brand-mark">Orbit</span>
  <span class="brand-sub">Rhythm</span>
</div>
