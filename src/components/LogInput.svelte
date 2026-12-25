<script lang="ts">
  import { parseRows } from '../lib/parser';
  import { connectWtis, requestImport } from '../lib/wtis';

  let { value = $bindable() }: { value: string } = $props();
  let message = $state('');

  // The import button only shows when the browser extension is installed.
  let canImport = $state(false);
  let importing = $state(false);

  $effect(() =>
    connectWtis({
      ready: () => (canImport = true),
      result: ({ log, error }) => {
        importing = false;
        if (log) replaceLog(log);
        else message = error ?? 'The import did not return a log.';
      },
    }),
  );

  function importLog() {
    importing = true;
    message = '';
    requestImport();
  }

  function replaceLog(text: string) {
    if (!parseRows(text).rows.length) {
      message = 'No entries or exits in what you pasted. Copy the rows of the WTIS table and try again.';
      return;
    }
    value = text.trim();
    message = '';
  }

  // Paste works anywhere on the page. Inside the text box the browser handles it as usual.
  function onpaste(e: ClipboardEvent) {
    if (e.target instanceof HTMLTextAreaElement) return;
    e.preventDefault();
    replaceLog(e.clipboardData?.getData('text/plain') ?? '');
  }

  async function pasteFromClipboard() {
    try {
      replaceLog(await navigator.clipboard.readText());
    } catch {
      message = 'The browser did not allow reading the clipboard. Press Ctrl+V instead.';
    }
  }
</script>

<svelte:window {onpaste} />

<section>
  <header>
    <h2><label for="log">Entry and exit log</label></h2>
    <div class="actions">
      {#if canImport}
        <button type="button" class="primary" disabled={importing} onclick={importLog}>
          {importing ? 'Importing…' : 'Import from WTIS'}
        </button>
      {/if}
      <button type="button" class={{ primary: !canImport }} onclick={pasteFromClipboard}>Paste log</button>
      {#if value}<button type="button" onclick={() => ((value = ''), (message = ''))}>Clear</button>{/if}
    </div>
  </header>
  <textarea
    id="log"
    bind:value
    oninput={() => (message = '')}
    spellcheck="false"
    wrap="off"
    placeholder="Entry  Main door  09:00"
  ></textarea>
  <p role="status">{message}</p>
  <p class="hint">
    A new paste replaces the old log. Typing works too: Entry or Exit, a location and a time, separated by a tab or two
    spaces. The log stays in this browser.
  </p>
</section>

<style>
  textarea {
    display: block;
    width: 100%;
    height: 8rem;
    padding: 0.9rem 1rem;
    border: 1px solid var(--line);
    border-radius: 0.75rem;
    background: var(--field);
    color: inherit;
    font: 0.85rem/1.7 ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace;
    resize: vertical;
  }
  header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.75rem; }
  h2 { margin: 0; }
  .actions { display: flex; flex-direction: row-reverse; gap: 0.25rem; }
  button {
    padding: 0.5rem 1rem;
    border: 0;
    border-radius: 0.6rem;
    background: none;
    color: inherit;
    font: inherit;
    font-weight: 500;
    cursor: pointer;
  }
  button:hover { background: var(--line); }
  button:disabled { opacity: 0.6; cursor: progress; }
  .primary, .primary:hover { background: var(--ink); color: var(--ground); }
  p { margin: 0.75rem 0 0; font-size: 0.9rem; color: var(--warn); }
  p:empty { display: none; }
  .hint { max-width: 60ch; color: var(--muted); }
</style>
