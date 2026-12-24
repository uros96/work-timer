<script lang="ts">
  import type { Metrics } from '../lib/metrics';
  import { clock, span } from '../lib/format';

  let { result, now }: { result: Metrics; now: Date } = $props();

  interface Seg {
    kind: 'work' | 'break' | 'left';
    left: number;
    width: number;
    title: string;
  }

  const view = $derived.by(() => {
    const ivs = result.intervals;
    if (!ivs.length) return null;

    const start = ivs[0].start.getTime();
    const lastEnd = ivs[ivs.length - 1].end.getTime();
    const goal = result.predictedEnd?.getTime() ?? lastEnd;
    const end = Math.max(goal, lastEnd);
    const total = Math.max(end - start, 1);
    const pct = (t: number) => ((t - start) / total) * 100;

    const segs: Seg[] = [];
    const add = (kind: Seg['kind'], from: number, to: number, title: string) =>
      segs.push({ kind, left: pct(from), width: Math.max(pct(to) - pct(from), 0.4), title });

    ivs.forEach((iv, i) => {
      add('work', iv.start.getTime(), iv.end.getTime(), `${clock(iv.start)}–${clock(iv.end)}`);
      const next = ivs[i + 1];
      if (next && next.start > iv.end) {
        add('break', iv.end.getTime(), next.start.getTime(), `Break ${span(next.start.getTime() - iv.end.getTime())}`);
      }
    });
    if (goal > lastEnd) add('left', lastEnd, goal, `${span(goal - lastEnd)} to go`);

    const t = now.getTime();
    return {
      segs,
      nowPct: t >= start && t <= end ? pct(t) : null,
      from: clock(new Date(start)),
      to: clock(new Date(end)),
    };
  });
</script>

<section class="day" aria-label="Your day">
  <div class="track">
    {#if view}
      {#each view.segs as seg}
        <div class="seg seg-{seg.kind}" style:left="{seg.left}%" style:width="{seg.width}%" title={seg.title}></div>
      {/each}
      {#if view.nowPct !== null}
        <div class="now" style:left="{view.nowPct}%"></div>
      {/if}
    {/if}
  </div>
  <div class="track-ends"><span>{view?.from ?? ''}</span><span>{view?.to ?? ''}</span></div>
  <ul class="legend">
    <li><i class="sw sw-work"></i>Worked</li>
    <li><i class="sw sw-break"></i>Break</li>
    <li><i class="sw sw-left"></i>Still to go</li>
  </ul>
</section>
