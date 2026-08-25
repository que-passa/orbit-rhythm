<script lang="ts">
  import "./app.css"
  import DeviceShell from "./components/DeviceShell.svelte"
  import OrbitStage from "./components/OrbitStage.svelte"
  import { createProject, setProject } from "$lib/project.svelte"

  const project = createProject()
  setProject(project)
</script>

<svelte:window onbeforeunload={() => project.stop()} />

<DeviceShell>
  <OrbitStage />
</DeviceShell>
