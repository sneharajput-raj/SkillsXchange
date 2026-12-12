import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { supabaseBackendPlugin } from './supabaseBackend.js';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      supabaseBackendPlugin({
        supabaseUrl: env.VITE_SUPABASE_URL || env.SUPABASE_URL || '',
        supabaseKey:
          env.VITE_SUPABASE_ANON_KEY ||
          env.SUPABASE_ANON_KEY ||
          env.SUPABASE_SERVICE_ROLE_KEY ||
          '',
      }),
    ],
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true,
    },
    preview: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true,
    },
    build: {
      outDir: 'dist',
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            'ui-vendor': ['lucide-react', 'recharts', 'axios'],
          },
        },
      },
    },
  };
});
