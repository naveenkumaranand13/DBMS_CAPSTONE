import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The dev server is exposed through a Cloudflare quick tunnel for the preview.
// allowedHosts: true is safe here because this config is only used for demos.
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    host: true,
    port: 4173,
    allowedHosts: true,
  },
});
