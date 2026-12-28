import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { serviceWorkerPlugin } from './build/serviceWorker.ts';

// The app is hosted as a sub-folder of the Drelz GitHub Pages site:
// https://drelz.github.io/MusicBuddy/
export default defineConfig({
  base: '/MusicBuddy/',
  plugins: [react(), serviceWorkerPlugin()],
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
  },
});
