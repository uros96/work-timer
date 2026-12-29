<script lang="ts">
  import { compute, type FridayChoice } from './lib/metrics';
  import { layoutDay } from './lib/day';
  import { clock, span } from './lib/format';
  import { currentPermission, notifyDone, requestPermission, type Permission } from './lib/notify';
  import Sky from './components/Sky.svelte';
  import Readout from './components/Readout.svelte';
  import Notify from './components/Notify.svelte';
  import Switch from './components/Switch.svelte';
  import ThemeToggle from './components/ThemeToggle.svelte';
  import Intervals from './components/Intervals.svelte';
  import LogInput from './components/LogInput.svelte';

  const LOG_KEY = 'work-timer:log';
  const NOTIFY_KEY = 'work-timer:notify';
  const FRIDAY_KEY = 'work-timer:friday';

  let log = $state(localStorage.getItem(LOG_KEY) ?? '');
  let now = $state(new Date());
  const initialPermission = currentPermission();
  let permission = $state<Permission>(initialPermission);
  let notifyOn = $state(localStorage.getItem(NOTIFY_KEY) === '1' && initialPermission === 'granted');

  function savedFriday(): FridayChoice | null {
    try {
      return JSON.parse(localStorage.getItem(FRIDAY_KEY) ?? 'null');
    } catch {
      return null;
    }
  }
  // On by default on Fridays. Switching it by hand lasts for that day only.
  let friday = $state(savedFriday());

  const result = $derived(compute(log, now, friday));
  const day = $derived(layoutDay(result));
  const done = $derived(result.intervals.length > 0 && result.remainMs <= 0);

  async function toggleNotify() {
    if (notifyOn) {
      notifyOn = false;
      return;
    }
    permission = await requestPermission();
    notifyOn = permission === 'granted';
  }

  function toggleFriday() {
    friday = { day: result.day.toDateString(), on: !result.fridayMode };
    localStorage.setItem(FRIDAY_KEY, JSON.stringify(friday));
    wasDone = done; // Reaching the target by flipping the switch is not worth a notification.
  }

  $effect(() => {
    localStorage.setItem(LOG_KEY, log);
  });

  $effect(() => {
    localStorage.setItem(NOTIFY_KEY, notifyOn ? '1' : '0');
  });

  $effect(() => {
    const id = setInterval(() => (now = new Date()), 1000);
    return () => clearInterval(id);
  });

  // Notify once, when the target is reached while this page is open (not on load).
  let wasDone: boolean | null = null;
  $effect(() => {
    if (notifyOn && wasDone === false && done) notifyDone();
    wasDone = done;
  });

  $effect(() => {
    if (!result.intervals.length) document.title = 'Work timer';
    else if (done) document.title = 'You can go home · Work timer';
    else if (result.predictedEnd) document.title = `${span(result.remainMs)} to go · Work timer`;
    else document.title = 'Work timer';
  });
</script>

<Sky {day} {done}>
  {#snippet bar()}
    <h1>Work timer</h1>
    <div class="controls">
      <Switch label="Friday mode" title="Count to 7.5 hours instead of 8" checked={result.fridayMode} ontoggle={toggleFriday} />
      <Notify enabled={notifyOn} {permission} ontoggle={toggleNotify} />
      <ThemeToggle />
    </div>
  {/snippet}
  <Readout {result} />
</Sky>

<main>
  <div class="ends">
    {#if day}
      <span>{clock(day.start)}</span>
      <span>{day.end ? clock(day.end) : ''}</span>
    {/if}
  </div>
  <div class="columns">
    <LogInput bind:value={log} />
    <Intervals {result} {now} />
  </div>
</main>

<style>
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1rem; }
  .ends {
    display: flex;
    justify-content: space-between;
    width: var(--dial);
    min-height: 1.6rem;
    margin: 0.5rem auto 0;
    padding-inline: 1.5%;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  .columns {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
    gap: 2.5rem 4rem;
    max-width: 68rem;
    margin: 0 auto;
    padding: 1.25rem var(--gutter) 2rem;
  }
</style>
