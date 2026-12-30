import { defineConfig } from 'vite'

export default defineConfig({
  preview: {
    // The public preview hostname is assigned per worker/session.
    allowedHosts: true,
  },
})
