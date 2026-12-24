<script lang="ts">
  import type { Metrics } from '../lib/metrics';
  import { dateTime, hhmmss } from '../lib/format';

  let { result, now }: { result: Metrics; now: Date } = $props();
</script>

<section class="intervals">
  <h2>Intervals</h2>
  <table>
    <thead>
      <tr><th>In</th><th>Out</th><th class="num">Duration</th><th></th></tr>
    </thead>
    <tbody>
      {#each result.intervals as iv}
        <tr>
          <td>{dateTime(iv.start, now)}</td>
          <td>{iv.open ? 'now' : dateTime(iv.end, now)}</td>
          <td class="num">{hhmmss(Math.max(0, iv.end.getTime() - iv.start.getTime()))}</td>
          <td class={["status", iv.open && "is-open"]}>{iv.open ? 'Running' : ''}</td>
        </tr>
      {:else}
        <tr><td colspan="4" class="empty">Nothing to show yet.</td></tr>
      {/each}
    </tbody>
  </table>
  {#if result.warnings.length}
    <p class="notes">{result.warnings.join(' ')}</p>
  {/if}
</section>
