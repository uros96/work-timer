<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';

  type Theme = 'light' | 'dark';
  const KEY = 'work-timer:theme'; // Also read in index.html, before the first paint.

  const systemDark = new MediaQuery('prefers-color-scheme: dark');
  const saved = localStorage.getItem(KEY);

  // Follows the system until you pick a theme yourself.
  let chosen = $state<Theme | null>(saved === 'light' || saved === 'dark' ? saved : null);
  const theme = $derived<Theme>(chosen ?? (systemDark.current ? 'dark' : 'light'));
  const other = $derived<Theme>(theme === 'dark' ? 'light' : 'dark');

  function toggle() {
    chosen = other;
    localStorage.setItem(KEY, chosen);
    document.documentElement.style.colorScheme = chosen;
  }
</script>

<button type="button" onclick={toggle} aria-label="Switch to {other} theme" title="Switch to {other} theme">
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {#if other === 'light'}
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
    {:else}
      <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
    {/if}
  </svg>
</button>

<style>
  button {
    display: grid;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    margin-right: -0.5rem;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    color: inherit;
    cursor: pointer;
  }
  button:hover { background: color-mix(in srgb, currentColor 14%, transparent); }
  svg { width: 1.4rem; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
</style>
