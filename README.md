# WebExtension Vite Starter

A [Vite](https://vitejs.dev/) powered WebExtension ([Chrome](https://developer.chrome.com/docs/extensions/reference/), [FireFox](https://addons.mozilla.org/en-US/developers/), etc.) starter template.

<p align="center">
<sub>Popup</sub><br/>
<img width="655" src="https://user-images.githubusercontent.com/11247099/126741643-813b3773-17ff-4281-9737-f319e00feddc.png"><br/>
<sub>Options Page</sub><br/>
<img width="655" src="https://user-images.githubusercontent.com/11247099/126741653-43125b62-6578-4452-83a7-bee19be2eaa2.png"><br/>
<sub>Inject Vue App into the Content Script</sub><br/>
<img src="https://user-images.githubusercontent.com/11247099/130695439-52418cf0-e186-4085-8e19-23fe808a274e.png">
</p>

## Features

- ⚡️ **Instant HMR** - use **Vite** on dev (no more refresh!)
- 🥝 Vue 3 - Composition API, [`<script setup>` syntax](https://github.com/vuejs/rfcs/blob/master/active-rfcs/0040-script-setup.md) and more!
- 💬 Effortless communications - powered by [`webext-bridge`](https://github.com/antfu/webext-bridge) and [VueUse](https://github.com/antfu/vueuse) storage
- 🍃 [Windi CSS](https://windicss.org/) - on-demand CSS utilities
- 🦾 [TypeScript](https://www.typescriptlang.org/) - type safe
- 📦 [Components auto importing](./src/components)
- 🌟 [Icons](./src/components) - Access to icons from any iconset directly
- 🖥 Content Script - Use Vue even in content script
- 🌍 WebExtension - isomorphic extension for Chrome, Firefox, and others
- 📃 Dynamic `manifest.json` with full type support

## Pre-packed

### WebExtension Libraries

- [`webextension-polyfill`](https://github.com/mozilla/webextension-polyfill) - WebExtension browser API Polyfill with types
- [`webext-bridge`](https://github.com/antfu/webext-bridge) - effortlessly communication between contexts

### Vite Plugins

- [`unplugin-auto-import`](https://github.com/antfu/unplugin-auto-import) - Directly use `browser` and Vue Composition API without importing
- [`unplugin-vue-components`](https://github.com/antfu/vite-plugin-components) - components auto import
- [`unplugin-icons`](https://github.com/antfu/unplugin-icons) - icons as components
  - [Iconify](https://iconify.design) - use icons from any icon sets [🔍Icônes](https://icones.netlify.app/)
- [`vite-plugin-windicss`](https://github.com/antfu/vite-plugin-windicss) - WindiCSS support

### Vue Plugins

- [VueUse](https://github.com/antfu/vueuse) - collection of useful composition APIs

### UI Frameworks

- [Windi CSS](https://github.com/windicss/windicss) - next generation utility-first CSS framework

### Coding Style

- Use Composition API with [`<script setup>` SFC syntax](https://github.com/vuejs/rfcs/pull/227)
- [ESLint](https://eslint.org/) with [@antfu/eslint-config](https://github.com/antfu/eslint-config), single quotes, no semi

### Dev tools

- [TypeScript](https://www.typescriptlang.org/)
- [pnpm](https://pnpm.js.org/) - fast, disk space efficient package manager
- [esno](https://github.com/antfu/esno) - TypeScript / ESNext node runtime powered by esbuild
- [npm-run-all](https://github.com/mysticatea/npm-run-all) - Run multiple npm-scripts in parallel or sequential
- [web-ext](https://github.com/mozilla/web-ext) - Streamlined experience for developing web extensions

## Use the Template

### GitHub Template

[Create a repo from this template on GitHub](https://github.com/antfu/vitesse-webext/generate).

### Clone to local

If you prefer to do it manually with the cleaner git history

> If you don't have pnpm installed, run: npm install -g pnpm

```bash
npx degit antfu/vitesse-webext my-webext
cd my-webext
pnpm i
```

## Usage

### Folders

- `src` - main source.
  - `contentScript` - scripts and components to be injected as `content_script`
  - `background` - scripts for background.
  - `components` - auto-imported Vue components that shared in popup and options page.
  - `styles` - styles shared in popup and options page
  - `manifest.ts` - manifest for the extension.
- `extension` - extension package root.
  - `assets` - static assets.
  - `dist` - built files, also serve stub entry for Vite on development.
- `scripts` - development and bundling helper scripts.

### Development

```bash
pnpm dev
```

Then **load extension in browser with the `extension/` folder**.

For Firefox developers, you can run the following command instead:

```bash
pnpm start:firefox
```

`web-ext` auto reload the extension when `extension/` files changed.

> While Vite handles HMR automatically in the most of the case, [Extensions Reloader](https://chrome.google.com/webstore/detail/fimgfedafeadlieiabdeeaodndnlbhid) is still recommanded for cleaner hard reloading.

### Build

To build the extension, run

```bash
pnpm build
```

And then pack files under `extension`, you can upload `extension.crx` or `extension.xpi` to appropriate extension store.

## Zen Editor (web)

Use the Zen writing page in a normal browser (no extension required):

**[https://kenng.github.io/pali-characters-browser-extension/](https://kenng.github.io/pali-characters-browser-extension/)**

The web editor can be installed as an app (Chrome/Edge install, or Add to Home Screen / Dock). After the first visit it keeps working offline; drafts stay in the browser’s local storage.

CI builds `dist-pages/` and deploys via GitHub Actions (`.github/workflows/deploy-pages.yml`).

**GitHub Pages settings** (one-time): **Settings → Pages → Build and deployment → Source:** **GitHub Actions** (not “Jekyll” / README on `master`, and not the generic workflow that uploads the whole repo).

After `master` is pushed (or run **Deploy GitHub Pages (Zen Editor)** under Actions), wait a minute and reload the link above. Local build: `pnpm run build:pages` → `dist-pages/`.

## Changelog

### 2.0.35 — 2026-12-27

- Zen Editor: show the ITRANS section in Quick Reference right after Quick Insert

### 2.0.34 — 2026-12-27

- Zen Editor: keep space below the page tabs in the pinned helper, and insert characters from Quick Insert

### 2.0.33 — 2026-12-27

- Zen Editor: align the Clear bin icon with the other toolbar icons

### 2.0.32 — 2026-12-27

- Zen Editor: use one upright keyboard icon for shortcuts and the pinned helper

### 2.0.31 — 2026-12-27

- Zen Editor: align the character-rail close button with the letter column

### 2.0.30 — 2026-12-27

- Zen Editor: match the character rail background to the editor canvas

### 2.0.29 — 2026-12-27

- Zen Editor: move the character toolbar to a right-side vertical rail, with the column-width control to its left

### 2.0.28 — 2026-12-27

- Zen Editor: move Clear to the left of Copy in the top toolbar

### 2.0.27 — 2026-12-27

- Make the web Zen Editor PWA available offline after the first visit

### 2.0.26 — 2026-12-27

- Fix the Zen Editor writing area sitting under the page tabs after the character toolbar is closed

### 2.0.25 — 2026-12-27

- Show the version and updated date on the web Zen Editor

### 2.0.24 — 2026-12-27

- Use **Pali Keyboard** in the web Zen Editor title, description, and related SEO so searches for a Pali keyboard can find the page

### 2.0.23 — 2026-12-26

- Fix ITRANS on phones: convert sequences from the typed text so Android and iOS on-screen keyboards still produce ā, ī, ū, and the other Pāli letters

### 2.0.22 — 2026-12-26

- Zen Editor: on mobile, hide the character-toolbar lamp, keep the Pāli Zen title, and leave only the toolbar sticky so the title and page tabs scroll away

### 2.0.21 — 2026-12-26

- Zen Editor: keep a visible Copy button on mobile so page content can be copied without selecting the text
- Zen Editor: make the top menu more opaque, align Copy with the other toolbar buttons, and move Clear to the end of the page tabs
- Zen Editor: hide Save draft, full screen, and pin helper on mobile
- Zen Editor: show the ITRANS label on mobile
- Use `icon-192.png` as the Apple home-screen icon for the web Zen Editor

### 2.0.20 — 2026-12-26

- Allow the web Zen Editor to be installed as a PWA (standalone window, home screen / dock)

### 2.0.19 — 2026-12-26

- Use both **Pali** and **Pāḷi** in the web Zen Editor title, description, and crawlable fallback so searches for either spelling can find the page

### 2.0.18 — 2026-12-26

- Add SEO meta, Open Graph, and a crawlable fallback to the web Zen Editor

### 2.0.17 — 2026-12-25

- Fix ITRANS treating a single `i` as `ii`, so typing `hi` no longer becomes `ī`

### 2.0.16 — 2026-12-25

- Skip cross-origin iframes during init so pages such as Notion no longer throw a SecurityError

### 2.0.15 — 2026-12-25

- Fix ITRANS in nested editors such as Notion: completing `.t` no longer selects or clears the line

### 2.0.14 — 2026-12-13

- Host the Zen Editor on GitHub Pages (`pnpm build:pages`, Actions deploy workflow)

### 2.0.13 — 2026-09-12

- Zen Editor: column width control at the bottom (− / px / +); click the value to type a custom width

### 2.0.12 — 2026-09-12

- Zen Editor: character toolbar can be toggled off; a lightbulb restores it (preference remembered)

### 2.0.11 — 2026-09-12

- Dev: `pnpm run dev:editor` opens a hot-reloaded Zen Editor in the browser (no extension load required)
- Zen Editor: storage falls back to `localStorage` outside the extension so Vite preview works

### 2.0.10 — 2026-09-12

- Zen Editor: font size control in the header (default 16px)

### 2.0.9 — 2026-09-12

- Zen Editor: multiple pages with tabs; double-click a tab to rename

### 2.0.8 — 2026-09-12

- Renamed the extension to **Pali (Pāḷi) Easy Keyboard** and refreshed store icons
- Improved Zen Editor layout and structure

### 2.0.7 — 2026-09-06

- Zen Editor now has its own ITRANS toggle (independent of the popup / extension-wide setting)
- Popup UI polish around Enable / ITRANS controls

## Credits

![](https://user-images.githubusercontent.com/11247099/127029137-6b5ad5db-76c4-4061-86ff-489911a8adfb.png)

This template is originally made for the [volta.net](https://volta.net) browser extension.

## Variations

This is a variant of [Vitesse](https://github.com/antfu/vitesse), check out the [full variations list](https://github.com/antfu/vitesse#variations).
