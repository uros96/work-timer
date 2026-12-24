<script lang="ts">
  import { compute } from './lib/metrics';
  import { span } from './lib/format';
  import { currentPermission, notifyDone, requestPermission, type Permission } from './lib/notify';
  import Hero from './components/Hero.svelte';
  import Notify from './components/Notify.svelte';
  import DayTrack from './components/DayTrack.svelte';
  import Stats from './components/Stats.svelte';
  import Intervals from './components/Intervals.svelte';
  import LogInput from './components/LogInput.svelte';

  const LOG_KEY = 'work-timer:log';
  const NOTIFY_KEY = 'work-timer:notify';

  let log = $state(localStorage.getItem(LOG_KEY) ?? '');
  let now = $state(new Date());
  const initialPermission = currentPermission();
  let permission = $state<Permission>(initialPermission);
  let notifyOn = $state(localStorage.getItem(NOTIFY_KEY) === '1' && initialPermission === 'granted');

  const result = $derived(compute(log, now));
  const done = $derived(result.intervals.length > 0 && result.remainMs <= 0);

  async function toggleNotify() {
    if (notifyOn) {
      notifyOn = false;
      return;
    }
    permission = await requestPermission();
    notifyOn = permission === 'granted';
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

<main class="page">
  <Hero {result} />
  <Notify enabled={notifyOn} {permission} ontoggle={toggleNotify} />
  <DayTrack {result} {now} />
  <Stats {result} />
  <Intervals {result} {now} />
  <LogInput bind:value={log} />
</main>
