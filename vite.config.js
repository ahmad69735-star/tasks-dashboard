import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Use an RTL base and enable hot reloading by default.  This configuration
// enables React support and picks up our Tailwind CSS.  See package.json
// for additional dependencies.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});