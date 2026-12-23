import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // During development, /api calls are forwarded to the backend.
    proxy: { '/api': 'http://localhost:4000' },
  },
});
