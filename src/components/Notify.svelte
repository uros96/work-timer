<script lang="ts">
  import type { Permission } from '../lib/notify';
  import Switch from './Switch.svelte';

  let { enabled, permission, ontoggle }: { enabled: boolean; permission: Permission; ontoggle: () => void } = $props();
</script>

{#if permission === 'denied'}
  <p>Notifications are blocked in your browser settings</p>
{:else if permission !== 'unsupported'}
  <div>
    {#if enabled}<p>Keep this tab open</p>{/if}
    <Switch label="Notify me" checked={enabled} {ontoggle} />
  </div>
{/if}

<style>
  div { display: flex; align-items: center; gap: 1rem; }
  p { margin: 0; font-size: 0.875rem; }
</style>
