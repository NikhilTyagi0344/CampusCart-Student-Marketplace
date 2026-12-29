import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite configuration for CampusCart frontend (port 5174) with API and Socket.IO proxy to Express backend (port 5001)
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5001',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://127.0.0.1:5001',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://127.0.0.1:5001',
        changeOrigin: true,
        ws: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom', 'zustand'],
          'charts-vendor': ['recharts'],
          'motion-vendor': ['framer-motion', 'lucide-react'],
        },
      },
    },
  },
});
