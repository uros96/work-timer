<script lang="ts">
  import type { Permission } from '../lib/notify';

  let { enabled, permission, ontoggle }: { enabled: boolean; permission: Permission; ontoggle: () => void } = $props();
</script>

{#if permission !== 'unsupported'}
  <div class="notify">
    {#if permission === 'denied'}
      <p class="hint">Notifications are blocked for this site. Allow them in your browser's site settings to turn this on.</p>
    {:else}
      <button type="button" class="notify-btn" aria-pressed={enabled} onclick={ontoggle}>
        {enabled ? 'Notification on' : 'Notify me when I can leave'}
      </button>
      {#if enabled}<span class="hint">Keep this tab open.</span>{/if}
    {/if}
  </div>
{/if}
