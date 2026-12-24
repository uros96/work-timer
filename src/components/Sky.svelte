<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { cubicInOut } from 'svelte/easing';
  import { prefersReducedMotion, Tween } from 'svelte/motion';
  import type { Day } from '../lib/day';

  let { day, done, bar, children }: { day: Day | null; done: boolean; bar: Snippet; children: Snippet } = $props();

  // A half circle, so equal time is equal distance along the arc.
  const R = 460;
  const ARC = `M${500 - R} 500 A${R} ${R} 0 0 1 ${500 + R} 500`;

  // The sun travels to its place on load and after a paste; ticks move it directly.
  const sun = new Tween(0, { easing: cubicInOut });
  $effect(() => {
    const target = day?.sun ?? 0;
    const far = Math.abs(target - untrack(() => sun.target)) > 0.01;
    sun.set(target, { duration: far && !prefersReducedMotion.current ? 1600 : 0 });
  });

  // The arc fills in behind the sun. What is left stays as the thin base line.
  const drawn = $derived(
    (day?.segments ?? [])
      .filter((s) => s.kind !== 'left' && s.from < sun.current)
      .map((s) => ({ ...s, to: Math.min(s.to, sun.current) })),
  );

  const angle = $derived(Math.PI * (1 - sun.current));
  const x = $derived(500 + R * Math.cos(angle));
  const y = $derived(500 - R * Math.sin(angle));
</script>

<header class={["sky", done && "done"]} style:--p={sun.current}>
  <div class="layer noon"></div>
  <div class="layer golden"></div>
  <div class="layer dusk"></div>

  <div class="bar">{@render bar()}</div>

  <div class="dial">
    <svg viewBox="0 0 1000 500" aria-hidden="true">
      <circle class="halo" cx={x} cy={y} r="74" />
      <path class="base" d={ARC} />
      {#each drawn as s}
        <path
          class={s.kind}
          d={ARC}
          pathLength="1000"
          stroke-dasharray="{(s.to - s.from) * 1000} 2000"
          stroke-dashoffset={-s.from * 1000}
        />
      {/each}
      <circle class="sun" cx={x} cy={y} r="38" />
    </svg>
    <div class="readout">{@render children()}</div>
  </div>
</header>

<style>
  .sky {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 2.5rem;
    color: var(--sky-ink);
    background: var(--sky-morning);
    transition: color 1.2s;
  }
  .sky.done { --sky-ink: #fff; }

  .layer { position: absolute; inset: 0; z-index: -1; }
  .noon { background: var(--sky-noon); opacity: clamp(0, var(--p) * 2.4, 1); }
  .golden { background: var(--sky-golden); opacity: clamp(0, (var(--p) - 0.5) * 2.2, 1); }
  .dusk { background: var(--sky-dusk); opacity: 0; transition: opacity 1.2s; }
  .done .dusk { opacity: 1; }

  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem 1.5rem;
    padding: 1.25rem var(--gutter) 0;
  }

  .dial {
    position: relative;
    width: var(--dial);
    margin-inline: auto;
    container-type: inline-size;
  }
  svg { display: block; width: 100%; overflow: visible; }
  path { fill: none; stroke: currentColor; stroke-width: 12; }
  .base { stroke-width: 3; opacity: 0.4; }
  .break { stroke-width: 12; stroke: var(--break); }
  .over { stroke: var(--sun); }
  .sun { fill: var(--sun); }
  .halo { fill: var(--sun); opacity: 0.28; }

  .readout {
    position: absolute;
    inset: auto 0 0;
    padding-bottom: 3.5cqi;
    text-align: center;
  }
</style>
