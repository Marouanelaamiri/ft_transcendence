/// <reference types="vite/client" />

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,

    // added by askour for docker desktop windows
    watch: {
      usePolling: true,
      interval: 300,
    }
  },
});