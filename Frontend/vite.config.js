import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dns from 'node:dns';
import tailwindcss from '@tailwindcss/vite'
import path from 'path';

// Fix for localhost resolution order (Node.js v17+)
dns.setDefaultResultOrder('verbatim');

export default defineConfig({
  plugins: [
    react(),
    tailwindcss()
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    strictPort: true, // Exit if port is already in use
    host: 'localhost', // Explicitly set host
    hmr: {
      protocol: 'ws',
      host: 'localhost',
      port: 5173,
      clientPort: 5173, // Important: forces client to use this port
      timeout: 5000,
      overlay: true, // Show errors overlay
    },
    watch: {
      usePolling: false, // Set to true if you're on WSL2
      interval: 1000,
    },
    cors: {
      origin: [
        'http://localhost:5173', 
        'http://192.168.18.28:5173', 
        'https://vrx.riseuptech.com.np'
      ],
      credentials: true,
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, '/api'),
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.log('Proxy error:', err);
          });
          proxy.on('proxyReq', (proxyReq, req, _res) => {
            console.log('Proxying:', req.method, req.url);
          });
        },
      },
    },
  },
  preview: {
    port: 5173,
    strictPort: true,
    host: 'localhost',
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
});