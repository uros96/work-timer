<script lang="ts">
  import type { Metrics } from '../lib/metrics';
  import { dateTime, hhmmss, span } from '../lib/format';
  import Switch from './Switch.svelte';

  let { result, now, ontogglefriday }: { result: Metrics; now: Date; ontogglefriday: () => void } = $props();

  const rows = $derived(
    result.intervals.map((iv, i) => {
      const next = result.intervals[i + 1];
      return {
        ...iv,
        worked: Math.max(0, iv.end.getTime() - iv.start.getTime()),
        pause: next ? next.start.getTime() - iv.end.getTime() : 0,
      };
    }),
  );
</script>

<section>
  <header>
    <h2>Your day</h2>
    <Switch label="Friday mode" title="Count 7.5 hours in the office, breaks not included" checked={result.fridayMode} ontoggle={ontogglefriday} />
  </header>
  <dl>
    <div><dt>Worked</dt><dd>{hhmmss(result.totalWorkMs)}</dd></div>
    <div><dt>Break</dt><dd>{hhmmss(result.totalBreakMs)}</dd></div>
    <div><dt>Target</dt><dd>{span(result.targetMs)}</dd></div>
  </dl>

  {#if rows.length}
    <table>
      <thead><tr><th>In</th><th>Out</th><th>Duration</th></tr></thead>
      <tbody>
        {#each rows as row}
          <tr>
            <td>{dateTime(row.start, now)}</td>
            <td>{row.open ? 'Still in' : dateTime(row.end, now)}</td>
            <td>{hhmmss(row.worked)}</td>
          </tr>
          {#if row.pause > 0}
            <tr class="pause"><td colspan="2">Break</td><td>{hhmmss(row.pause)}</td></tr>
          {/if}
        {/each}
      </tbody>
    </table>
  {/if}
  {#each result.warnings as warning}
    <p class="warning">{warning}</p>
  {/each}
</section>

<style>
  header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.75rem; }
  h2 { margin: 0; }
  dl { display: grid; grid-template-columns: repeat(3, auto); justify-content: space-between; gap: 1rem; margin: 0 0 1.75rem; }
  dt { color: var(--muted); font-size: 0.9rem; }
  dd { margin: 0; font-size: clamp(1.2rem, 5vw, 1.5rem); font-weight: 600; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th { color: var(--muted); font-size: 0.9rem; font-weight: 400; }
  th, td { padding: 0.55rem 0; text-align: left; }
  th:last-child, td:last-child { text-align: right; }
  .pause td { color: var(--muted); border-block: 1px dashed var(--line); font-size: 0.9rem; }
  .warning { margin: 0.75rem 0 0; color: var(--warn); font-size: 0.9rem; }
</style>
