import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  // Load env file based on `mode` in the current working directory.
  // Set the third parameter to '' to load all env regardless of the `VITE_` prefix.
  const env = loadEnv(mode, process.cwd(), '');
  
  return {
    plugins: [react()],

    build: {
      // Generate source maps for production debugging
      sourcemap: mode === 'development',

      // Optimize bundle size
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          landing: resolve(__dirname, 'landing.html'),
          app: resolve(__dirname, 'public/app.html')
        },
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom'],
            auth: ['auth0-js'],
            ui: ['lucide-react'],
          },
        },
      },
    },
    
    // Define global constants
    define: {
      __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '1.0.0'),
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    },
    
    // Environment variables configuration
    envPrefix: 'VITE_',
    
    optimizeDeps: {
      exclude: ['lucide-react'],
    },
    
    server: {
      port: 5173,
      host: true,
      // Configure dev server to serve landing.html as index
      open: '/',
      proxy: {
        '/auth': {
          target: env.VITE_API_BASE_URL || 'https://lead-to-close-autonomous.up.railway.app',
          changeOrigin: true,
          secure: false,
        },
        '/api': {
          target: env.VITE_API_BASE_URL || 'https://lead-to-close-autonomous.up.railway.app',
          changeOrigin: true,
          secure: false,
        },
      },
    },
    
    // Preview server configuration
    preview: {
      port: 4173,
      host: true,
    },
  };
});