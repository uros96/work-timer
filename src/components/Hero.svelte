<script lang="ts">
  import type { Metrics } from '../lib/metrics';
  import { clock, hhmmss, span } from '../lib/format';

  let { result }: { result: Metrics } = $props();

  const view = $derived.by(() => {
    const r = result;
    if (!r.intervals.length) {
      return {
        state: 'empty',
        label: 'When can I go home?',
        time: 'Paste a log',
        sub: 'Add your entry and exit log below and the finish time shows up here.',
      };
    }
    if (r.overtimeMs > 0) {
      return {
        state: 'done',
        label: 'You can go home',
        time: r.overtimeMs < 60_000 ? 'Now' : `+${span(r.overtimeMs)}`,
        sub: `Over today's target by ${hhmmss(r.overtimeMs)}.`,
      };
    }
    if (r.remainMs <= 0) {
      return { state: 'done', label: 'You can go home', time: 'Now', sub: "You've reached today's target." };
    }
    if (r.predictedEnd) {
      return {
        state: 'working',
        label: 'You can leave at',
        time: clock(r.predictedEnd),
        sub: `${hhmmss(r.remainMs)} to go`,
      };
    }
    return {
      state: 'paused',
      label: 'Finish time unknown',
      time: "You're out",
      sub: `${hhmmss(r.remainMs)} still to work. The finish time shows once you are back in.`,
    };
  });
</script>

<section class="hero" data-state={view.state} aria-live="polite">
  <p class="hero-label">{view.label}</p>
  <p class="hero-time">{view.time}</p>
  <p class="hero-sub">{view.sub}</p>
</section>
