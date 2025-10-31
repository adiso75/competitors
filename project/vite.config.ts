import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  server: {
    hmr: {
      overlay: false // Disable the error overlay to prevent caching issues
    },
    watch: {
      usePolling: true // Enable polling to ensure file changes are detected
    }
  },
  clearScreen: false // Keep the console output for better debugging
});