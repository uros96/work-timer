<script lang="ts">
  let { value = $bindable() }: { value: string } = $props();

  // Open on first load only when there is nothing to show yet.
  const startOpen = !value.trim();
</script>

<details class="log" open={startOpen}>
  <summary>Entry and exit log</summary>
  <textarea bind:value spellcheck="false" placeholder="Paste your log here, one line per entry or exit"></textarea>
  <p class="hint">
    Paste the WTIS table as it is. Rows marked <code>Valid? No</code> are ignored. You can also type
    <code>Entry</code> or <code>Exit</code>, a location and <code>YYYY-MM-DD HH:MM</code> (or just <code>HH:MM</code> for today),
    separated by a tab or two spaces. Your log stays in this browser.
  </p>
</details>
