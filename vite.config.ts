import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig(({ command }) => ({
  plugins: [svelte()],
  // GitHub Pages serves the site from /work-timer/, local dev from /.
  base: command === 'build' ? '/work-timer/' : '/',
  test: { environment: 'node' },
}));
