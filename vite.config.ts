import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const supabaseUrl = env.VITE_SUPABASE_URL?.replace(/\/$/, '')
  const anonKey = env.VITE_SUPABASE_ANON_KEY

  return {
    plugins: [react(), tailwindcss()],
    server: {
      watch: {
        ignored: ['**/modern-home-supabase-production.zip'],
      },
      proxy:
        supabaseUrl && anonKey
          ? {
              '/media/product-images': {
                target: supabaseUrl,
                changeOrigin: true,
                rewrite: (path) =>
                  path.replace(/^\/media\/product-images\//, '/storage/v1/object/product-images/'),
                headers: {
                  apikey: anonKey,
                  Authorization: `Bearer ${anonKey}`,
                },
              },
            }
          : undefined,
    },
  }
})
