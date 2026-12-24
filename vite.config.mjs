import {readFileSync} from 'node:fs'
import {defineConfig} from 'vite'

export default defineConfig({
  base: './',
  define: {__SKIN_VERSION__: JSON.stringify(readFileSync('install.py','utf8').match(/version="([^"]+)"/)[1])},
  esbuild: {jsx: 'automatic', jsxImportSource: 'preact'},
  build: {
    outDir: 'dist/compiled',
    target: ['es2022','safari15.4'], cssTarget: 'safari15.4',
    lib: {entry: 'frontend/app.js', formats: ['es'], fileName: () => 'app.js', cssFileName: 'style'},
    rollupOptions: {output: {inlineDynamicImports: true}}
  }
})
