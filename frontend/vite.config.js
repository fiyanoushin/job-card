import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // 5174 (not Vite's default 5173) so this project can run next to others.
    port: 5174,
    // Fail instead of silently moving to another port: the backend's
    // CORS settings only allow http://localhost:5174.
    strictPort: true,
  },
})
