import path from 'path';
import react from '@vitejs/plugin-react-swc';
import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts so the production build never loads Vitest.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  test: {
    environment: 'jsdom',
    setupFiles: 'src/test/setup.ts',
    // Tests replace fetch. Without this the app would also be pointed at
    // the production API, its default when VITE_API_URL is unset.
    env: {
      VITE_API_URL: 'https://api.test',
      VITE_GOOGLE_CLIENT_ID: 'test-client',
      VITE_EMBED_ALLOWED_PARENT_ORIGINS: '',
    },
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
