import { defineConfig } from 'vite'
import WindiCSS from 'vite-plugin-windicss'
import windiConfig from './windi.config'
import { r } from './scripts/utils'
import { sharedConfig } from './vite.config'

/** GitHub Pages project site: kenng.github.io/pali-characters-browser-extension/ */
const GH_PAGES_BASE = '/pali-characters-browser-extension/'

export default defineConfig({
  ...sharedConfig,
  root: r('src/editor'),
  base: GH_PAGES_BASE,
  build: {
    outDir: r('dist-pages'),
    emptyOutDir: true,
    sourcemap: false,
    terserOptions: {
      mangle: false,
    },
    rollupOptions: {
      input: r('src/editor/index.html'),
    },
  },
  plugins: [
    ...sharedConfig.plugins!,
    WindiCSS({
      config: windiConfig,
    }),
  ],
})