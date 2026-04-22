import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync } from 'fs';

export default defineConfig({
    plugins: [
        react(),
        {
            name: 'copy-files',
            closeBundle() {
                // Copy background.js, content.js, youtube-content.js and manifest.json to dist
                copyFileSync('background.js', 'dist/background.js');
                copyFileSync('content.js', 'dist/content.js');
                copyFileSync('youtube-content.js', 'dist/youtube-content.js');
                copyFileSync('manifest.json', 'dist/manifest.json');
                console.log('✅ Copied background.js, content.js, youtube-content.js and manifest.json to dist');
            }
        }
    ],
    base: './',
    build: {
        outDir: 'dist',
        rollupOptions: {
            input: {
                popup: 'popup.html'
            },
            output: {
                entryFileNames: '[name].js',
                chunkFileNames: '[name].js',
                assetFileNames: '[name].[ext]'
            }
        }
    }
});
