<script lang="ts">
  import type { Metrics } from '../lib/metrics';
  import { clock, hhmmss, span } from '../lib/format';

  let { result }: { result: Metrics } = $props();

  const view = $derived.by(() => {
    const r = result;
    const last = r.intervals.at(-1);
    if (!last) {
      return { label: 'When can I go home?', main: 'Paste your log', sub: 'Copy the WTIS rows, then paste here', words: true };
    }
    if (r.remainMs <= 0) {
      return {
        label: last.open ? 'You can go home' : 'Done for the day',
        main: r.overtimeMs < 60_000 ? 'Now' : `+${span(r.overtimeMs)}`,
        sub: `${hhmmss(r.overtimeMs)} over target`,
        words: false,
      };
    }
    if (r.predictedEnd) {
      return { label: 'You can leave at', main: clock(r.predictedEnd), sub: `${hhmmss(r.remainMs)} to go`, words: false };
    }
    return { label: 'Finish time unknown', main: "You're out", sub: `${hhmmss(r.remainMs)} left to work`, words: true };
  });
</script>

<!-- Only the headline is announced. The countdown changes every second. -->
<div aria-live="polite">
  <p class="label">{view.label}</p>
  <p class={['main', view.words && 'words', view.main.length > 5 && 'long']}>{view.main}</p>
</div>
<p class="sub">{view.sub}</p>

<style>
  p { margin: 0; }
  .label { font-size: clamp(0.875rem, 2.4cqi, 1.4rem); font-weight: 500; }
  .main {
    font-size: 23cqi;
    font-weight: 600;
    line-height: 0.98;
    letter-spacing: -0.04em;
    white-space: nowrap;
  }
  .main.long { font-size: 16cqi; line-height: 1.2; }
  .main.words { font-size: 11.5cqi; line-height: 1.35; letter-spacing: -0.045em; }
  .sub {
    font-size: clamp(1rem, 3.4cqi, 2rem);
    font-weight: 500;
    letter-spacing: -0.01em;
    font-variant-numeric: tabular-nums;
  }
</style>
