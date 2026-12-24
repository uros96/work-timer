<script lang="ts">
  import type { Metrics } from '../lib/metrics';
  import { clock, hhmmss, span } from '../lib/format';

  let { result }: { result: Metrics } = $props();

  const items = $derived([
    ['Started', clock(result.firstEntryTime)],
    ['Worked', hhmmss(result.totalWorkMs)],
    ['Break', hhmmss(result.totalBreakMs)],
    ['Target', span(result.targetMs)],
  ]);
</script>

<dl class="stats">
  {#each items as [label, value]}
    <div><dt>{label}</dt><dd>{value}</dd></div>
  {/each}
</dl>
