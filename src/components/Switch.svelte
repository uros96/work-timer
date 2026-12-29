<script lang="ts">
  let { label, checked, ontoggle, title }: { label: string; checked: boolean; ontoggle: () => void; title?: string } = $props();
</script>

<button type="button" role="switch" aria-checked={checked} {title} onclick={ontoggle}>
  {label}<span class="switch"></span>
</button>

<style>
  button {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.4rem 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-weight: 500;
    cursor: pointer;
  }
  .switch {
    width: 2.6rem;
    height: 1.5rem;
    padding: 0.2rem;
    border: 2px solid currentColor;
    border-radius: 1rem;
  }
  .switch::before {
    content: '';
    display: block;
    height: 100%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: currentColor;
    transition: translate 0.2s;
  }
  [aria-checked='true'] .switch { background: var(--sun); }
  [aria-checked='true'] .switch::before { translate: 1.1rem; background: #14213f; }
</style>
