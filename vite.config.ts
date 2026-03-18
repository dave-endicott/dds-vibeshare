import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // For GitHub Pages: set to '/<repo-name>/' in production
  base: process.env.GITHUB_ACTIONS ? '/dds-vibeshare/' : '/',
})
