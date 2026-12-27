<template>
  <div
    class="min-h-screen flex flex-col bg-[#FAF9F6] text-[#2D3436] font-sans transition-colors duration-500 overflow-x-clip"
    :class="{ 'zen-char-rail-open': showCharToolbar, 'zen-pinned': isPinned }" :style="{
      '--zen-header-height': `${headerHeight}px`,
      '--zen-desktop-offset': `${desktopContentOffset}px`,
      '--zen-rail-top': `${railTop}px`,
      '--zen-char-rail': showCharToolbar ? `${charRailWidth}px` : '0px',
      '--zen-right-inset': `${rightInset}px`,
    }">
    <!-- Mobile brand scrolls away; only the toolbar stays sticky -->
    <div class="md:hidden px-3 pt-3 pb-1 flex items-center gap-3">
      <div
        class="w-9 h-9 bg-[#E49B0F] rounded-xl flex items-center justify-center text-white font-serif italic text-lg shadow-lg shadow-[#E49B0F]/20 shrink-0">
        ā
      </div>
      <div>
        <h1 class="text-sm font-bold tracking-tight text-gray-900 leading-none">
          Pāli Zen Editor
        </h1>
        <p class="text-[10px] text-gray-400 font-bold uppercase tracking-[0.2em] mt-1">
          Focused Writing
        </p>
      </div>
    </div>

    <!-- Sophisticated Header -->
    <nav ref="headerRef"
      class="sticky md:fixed top-0 left-0 right-0 z-40 px-3 py-3 md:px-6 md:py-4 flex flex-wrap lg:flex-nowrap items-center gap-y-2 transition-all duration-500"
      :class="[isScrolled ? 'bg-[#FAF9F6] shadow-sm border-b border-gray-100' : 'bg-[#FAF9F6]']">
      <div class="hidden md:flex items-center gap-3 group cursor-default min-w-0">
        <div
          class="w-9 h-9 bg-[#E49B0F] rounded-xl flex items-center justify-center text-white font-serif italic text-lg shadow-lg shadow-[#E49B0F]/20 group-hover:rotate-12 transition-transform duration-500 shrink-0">
          ā
        </div>
        <div>
          <h1 class="text-sm font-bold tracking-tight text-gray-900 leading-none">
            Pāli Zen Editor
          </h1>
          <p class="text-[10px] text-gray-400 font-bold uppercase tracking-[0.2em] mt-1">
            Focused Writing
          </p>
        </div>
      </div>

      <div class="flex items-center gap-1 md:gap-2 w-full lg:w-auto lg:ml-auto min-w-0">
        <div class="flex items-center gap-1 md:gap-4 flex-1 lg:flex-none min-w-0 overflow-x-auto custom-scrollbar">
          <div class="flex items-center gap-1 mr-1 shrink-0" title="Editor font size">
            <button
              class="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:text-[#E49B0F] transition-all disabled:opacity-30 disabled:pointer-events-none"
              :disabled="fontSize <= FONT_SIZE_MIN" aria-label="Decrease font size" @click="adjustFontSize(-2)">
              <span class="text-sm font-bold leading-none">−</span>
            </button>
            <span class="text-[10px] font-bold text-gray-500 tabular-nums min-w-[2.25rem] text-center">{{ fontSize
              }}px</span>
            <button
              class="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:text-[#E49B0F] transition-all disabled:opacity-30 disabled:pointer-events-none"
              :disabled="fontSize >= FONT_SIZE_MAX" aria-label="Increase font size" @click="adjustFontSize(2)">
              <span class="text-sm font-bold leading-none">+</span>
            </button>
          </div>
          <div class="hidden md:flex items-center gap-2 mr-1 shrink-0"
            title="Save editor text to local storage and restore it next time">
            <span class="text-[9px] font-bold uppercase tracking-tighter text-gray-400 hidden sm:inline">Save
              draft</span>
            <button class="w-8 h-4 rounded-full transition-colors relative"
              :class="saveDraftEnabled ? 'bg-[#E49B0F]' : 'bg-gray-200'" :aria-pressed="saveDraftEnabled"
              aria-label="Toggle save draft" @click="saveDraftEnabled = !saveDraftEnabled">
              <div
                class="absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full shadow-sm transform transition-transform"
                :class="{ 'translate-x-4': saveDraftEnabled }"></div>
            </button>
          </div>
          <div class="flex items-center gap-2 mr-1 shrink-0"
            title="ITRANS in this editor only (does not change the extension-wide setting)">
            <span class="text-[9px] font-bold uppercase tracking-tighter text-gray-400">ITRANS</span>
            <button class="w-8 h-4 rounded-full transition-colors relative"
              :class="isItransEnabled ? 'bg-[#E49B0F]' : 'bg-gray-200'" :aria-pressed="isItransEnabled"
              aria-label="Toggle ITRANS in this editor" @click="toggleItrans">
              <div
                class="absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full shadow-sm transform transition-transform"
                :class="{ 'translate-x-4': isItransEnabled }"></div>
            </button>
          </div>
          <button class="hidden md:flex p-2 rounded-full transition-all text-gray-400 hover:text-[#E49B0F] shrink-0"
            :class="{ 'text-[#E49B0F]': isFullscreen }" title="Toggle Full Screen" aria-label="Toggle Full Screen"
            @click="toggleFullscreen">
            <carbon-minimize v-if="isFullscreen" class="text-xl" />
            <carbon-maximize v-else class="text-xl" />
          </button>
          <button
            class="inline-flex items-center justify-center p-2 rounded-full transition-all text-gray-400 hover:text-[#E49B0F] shrink-0"
            :class="{ 'text-[#E49B0F]': isPinned || showHelp }" title="Keyboard Shortcuts"
            aria-label="Keyboard Shortcuts" :aria-pressed="isPinned || showHelp" @click="toggleKeyboardHelper">
            <carbon-keyboard class="text-xl" />
          </button>
          <button class="hidden md:flex p-2 rounded-full transition-all text-gray-400 hover:text-[#E49B0F] shrink-0"
            :class="{ 'text-[#E49B0F]': showCharToolbar }" title="Toggle character toolbar"
            aria-label="Toggle character toolbar" :aria-pressed="showCharToolbar"
            @click="showCharToolbar = !showCharToolbar">
            <carbon-idea class="text-xl" />
          </button>
        </div>
        <button
          class="inline-flex items-center justify-center p-2 rounded-full transition-all text-gray-300 hover:text-red-400 shrink-0"
          title="Clear everything" aria-label="Clear everything" @click="clearText">
          <carbon-trash-can class="text-xl" />
        </button>
        <button
          class="flex items-center gap-1.5 ml-1 px-3.5 md:px-6 py-2 bg-[#2D3436] text-white rounded-full hover:bg-black transition-all shadow-md active:scale-95 text-xs font-bold uppercase tracking-widest leading-none h-[40px] shrink-0"
          title="Copy page content" aria-label="Copy page content" @click="copyToClipboard">
          <carbon-copy />
          <span>Copy</span>
        </button>
      </div>
    </nav>

    <!-- Page tabs -->
    <div ref="tabsRef"
      class="zen-page-tabs relative md:fixed left-0 right-0 z-30 px-3 md:px-6 pt-1 pb-2 transition-all duration-500 pointer-events-none"
      :class="[isScrolled ? 'bg-[#FAF9F6] border-b border-gray-100' : 'bg-[#FAF9F6]']"
      :style="{ paddingRight: rightInset ? `${rightInset + 12}px` : undefined }">
      <div class="flex items-center gap-2 w-full pointer-events-auto">
        <div class="flex items-center gap-1 overflow-x-auto custom-scrollbar flex-1 min-w-0">
          <div v-for="page in pages" :key="page.id" class="group relative flex items-center shrink-0">
            <button v-if="renamingPageId !== page.id"
              class="px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide transition-all max-w-[10rem] truncate"
              :class="page.id === activePageId
                ? 'bg-[#E49B0F]/15 text-[#E49B0F]'
                : 'text-gray-400 hover:text-gray-600 hover:bg-white/70'" :title="page.name"
              @click="switchPage(page.id)" @dblclick.stop="startRename(page)">
              {{ page.name }}
            </button>
            <input v-else :ref="(el) => setRenameInputRef(el, page.id)" v-model="renameDraft"
              class="px-3 py-1.5 rounded-full text-xs font-bold tracking-wide bg-white border border-[#E49B0F]/40 text-gray-800 outline-none shadow-sm w-28 max-w-[10rem]"
              maxlength="40" @keydown.enter.prevent="commitRename" @keydown.escape.prevent="cancelRename"
              @blur="commitRename" @click.stop>
            <button v-if="pages.length > 1 && renamingPageId !== page.id"
              class="absolute -right-1 -top-1 w-4 h-4 rounded-full bg-white border border-gray-100 text-gray-300 hover:text-red-400 hover:border-red-100 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow-sm"
              title="Delete page" @click.stop="deletePage(page.id)">
              <span class="text-[10px] leading-none">&times;</span>
            </button>
          </div>
          <button
            class="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-gray-300 hover:text-[#E49B0F] hover:bg-[#E49B0F]/10 transition-all"
            title="New page" @click="addPage">
            <carbon-add class="text-lg" />
          </button>
        </div>
      </div>
    </div>

    <div class="flex flex-1 relative transition-[padding] duration-500 ease-in-out" :style="contentInsetStyle">
      <!-- Content Area -->
      <main
        class="zen-main flex-1 flex flex-col items-center pb-20 px-4 md:px-6 transition-all duration-500 ease-in-out w-full mx-auto"
        :style="mainStyle">
        <!-- Writing Column -->
        <div class="w-full flex-1 flex flex-col transition-[max-width] duration-300"
          :style="{ maxWidth: `${editorWidth}px` }">
          <textarea ref="textareaRef" v-model="text" placeholder="Peace begins with the first word..."
            class="w-full bg-transparent p-0 leading-[1.7] resize-none focus:outline-none font-serif text-[#2D3436] placeholder-[#E49B0F]/20 min-h-[60vh] pb-32 overflow-hidden"
            :style="{ fontSize: `${fontSize}px` }" @keydown="handleKeydown" @beforeinput="handleBeforeInput"
            @input="handleInput" @compositionend="handleCompositionEnd"></textarea>
        </div>
      </main>

      <!-- Pinned Sidebar -->
      <aside v-if="isPinned"
        class="hidden md:flex fixed top-0 bottom-0 w-[320px] bg-white border-l border-gray-100 shadow-2xl z-20 flex-col px-8 overflow-y-auto custom-scrollbar animate-slide-left"
        :style="{ paddingTop: `${pinnedHelperTop}px`, right: showCharToolbar ? `${charRailWidth}px` : '0px' }">
        <div class="flex justify-between items-center mb-8">
          <div>
            <h2 class="text-lg font-bold tracking-tight">
              Quick Reference
            </h2>
            <p class="text-[9px] text-[#E49B0F] font-bold uppercase tracking-[0.2em] mt-1">
              Personal Assistant
            </p>
          </div>
          <button class="p-1.5 rounded-full hover:bg-gray-50 text-gray-300 transition-colors" @click="isPinned = false">
            <carbon-close class="text-lg" />
          </button>
        </div>
        <div class="text-sm" @mousedown="handleHelperMouseDown" @click="handleHelperClick" v-html="keyboardHelpContent">
        </div>
        <div class="mt-8 p-5 bg-amber-50 rounded-2xl border border-amber-100 mb-8">
          <div class="flex gap-2 text-amber-800 font-bold text-[10px] mb-1 uppercase tracking-wider">
            <carbon-information class="text-xs" />
            macOS Tip
          </div>
          <p class="text-[11px] text-amber-700 leading-relaxed">
            <code>⌘ Cmd + N</code> opens a new window — use <code>⌃ Ctrl + ⌘ Cmd + ⌥ Opt + N</code> for
            <strong>ñ</strong> instead.
          </p>
        </div>
      </aside>
    </div>

    <!-- Character rail -->
    <aside v-if="showCharToolbar"
      class="zen-char-rail fixed right-0 bottom-0 z-30 flex flex-col bg-[#FAF9F6] border-l border-gray-100"
      aria-label="Pāli characters">
      <div class="flex-1 w-full overflow-y-auto custom-scrollbar px-1 pb-3">
        <button
          class="sticky top-0 z-10 mx-auto mt-2 mb-1 w-9 h-9 md:w-11 md:h-11 flex items-center justify-center bg-[#FAF9F6] text-gray-300 hover:text-[#E49B0F] hover:bg-[#E49B0F]/10 rounded-xl transition-all"
          title="Hide character toolbar" aria-label="Hide character toolbar" @click="showCharToolbar = false">
          <carbon-close class="text-lg" />
        </button>
        <div v-for="(group, name) in charGroups" :key="name"
          class="flex flex-col items-center gap-0.5 py-1.5 border-t border-gray-100">
          <button v-for="char in group" :key="char"
            class="w-9 h-9 md:w-11 md:h-11 flex items-center justify-center hover:bg-[#E49B0F]/10 hover:text-[#E49B0F] rounded-xl transition-all text-lg md:text-xl font-medium active:scale-90"
            @mousedown.prevent @click="insertChar(char)">
            {{ char }}
          </button>
        </div>
      </div>
    </aside>

    <!-- Width control -->
    <div
      class="fixed bottom-5 z-40 flex items-center gap-1 px-2 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-gray-100 shadow-lg shadow-black/5"
      :style="{ right: `${rightInset + 20}px` }" title="Editor column width">
      <button
        class="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:text-[#E49B0F] transition-all disabled:opacity-30 disabled:pointer-events-none"
        :disabled="editorWidth <= EDITOR_WIDTH_MIN" aria-label="Decrease editor width"
        @click="adjustEditorWidth(-EDITOR_WIDTH_STEP)">
        <span class="text-sm font-bold leading-none">−</span>
      </button>
      <button v-if="!editingWidth"
        class="min-w-[4.5rem] px-1 text-[11px] font-bold text-gray-500 tabular-nums text-center hover:text-[#E49B0F] transition-colors"
        aria-label="Edit editor width" @click="startEditWidth">
        {{ editorWidth }}px
      </button>
      <input v-else ref="widthInputRef" v-model="widthDraft"
        class="w-16 px-1 py-0.5 text-[11px] font-bold text-gray-800 tabular-nums text-center bg-white border border-[#E49B0F]/40 rounded-md outline-none shadow-sm"
        inputmode="numeric" aria-label="Editor width in pixels" @keydown.enter.prevent="commitEditWidth"
        @keydown.escape.prevent="cancelEditWidth" @blur="commitEditWidth" @click.stop>
      <button
        class="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:text-[#E49B0F] transition-all disabled:opacity-30 disabled:pointer-events-none"
        :disabled="editorWidth >= EDITOR_WIDTH_MAX" aria-label="Increase editor width"
        @click="adjustEditorWidth(EDITOR_WIDTH_STEP)">
        <span class="text-sm font-bold leading-none">+</span>
      </button>
    </div>

    <!-- Sophisticated Overlay Components -->
    <Transition name="fade">
      <div v-if="showHelp"
        class="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#2D3436]/10 backdrop-blur-md"
        @click.self="showHelp = false">
        <div
          class="bg-white rounded-[40px] shadow-[0_40px_100px_rgba(228,155,15,0.15)] max-w-lg w-full p-10 animate-scale-up border border-white flex flex-col h-full max-h-[85vh]">
          <div class="flex justify-between items-center mb-10">
            <div>
              <h2 class="text-2xl font-bold tracking-tight">
                Keyboard Guide
              </h2>
              <p class="text-[10px] text-[#E49B0F] font-bold uppercase tracking-[0.2em] mt-2">
                The Golden Rule of
                Efficiency
              </p>
            </div>
            <div class="flex items-center gap-2">
              <button
                class="hidden md:flex w-10 h-10 rounded-full bg-gray-50 items-center justify-center text-xl text-gray-400 hover:text-[#E49B0F] transition-colors"
                title="Pin to sidebar" @click="isPinned = !isPinned; showHelp = false">
                <carbon-pin class="text-xl" />
              </button>
              <button
                class="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-xl text-gray-400 hover:text-[#E49B0F] transition-colors"
                @click="showHelp = false">
                &times;
              </button>
            </div>
          </div>

          <div class="flex-1 overflow-y-auto pr-4 custom-scrollbar space-y-8">
            <div @mousedown="handleHelperMouseDown" @click="handleHelperClick" v-html="keyboardHelpContent"></div>

            <div class="mt-8 p-6 bg-amber-50 rounded-2xl border border-amber-100">
              <div class="flex gap-3 text-amber-800 font-bold text-sm mb-2">
                <carbon-information />
                macOS Conflict Tip
              </div>
              <p class="text-xs text-amber-700 leading-relaxed">
                On macOS, <code>⌘ Cmd + N</code> opens a new window. For <strong>ñ</strong>, use
                <code>⌃ Ctrl + ⌘ Cmd + ⌥ Opt + N</code> (or Full Screen to reduce other conflicts).
              </p>
            </div>
          </div>

          <button
            class="mt-10 w-full py-5 bg-[#E49B0F] hover:bg-[#D48B00] text-white rounded-3xl font-bold transition-all shadow-xl shadow-[#E49B0F]/20 active:scale-[0.97]"
            @click="showHelp = false">
            I've
            got it
          </button>
        </div>
      </div>
    </Transition>

    <!-- Copy Status Toast -->
    <Transition name="slide-up">
      <div v-if="showToast"
        class="fixed bottom-20 left-1/2 -translate-x-1/2 bg-[#E49B0F] text-white px-8 py-4 rounded-full shadow-2xl shadow-[#E49B0F]/30 flex items-center gap-3 font-bold text-sm animate-fade-in z-[60] border border-white/20">
        <carbon-checkmark v-if="toastOk" />
        {{ toastMessage }}
      </div>
    </Transition>

    <footer
      class="mt-auto px-4 pb-24 pt-2 text-left md:text-center text-[10px] font-bold tracking-[0.15em] uppercase text-gray-400"
      :style="footerInsetStyle">
      v{{ appVersion }} · Updated {{ appUpdated }}
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed, onUnmounted, nextTick } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import {
  matchItransSuffix,
  onItransKeyDown,
  resetItransBuffer,
  shouldSkipItransInput,
  shouldSkipItransKeyDown,
} from '~/logic/itrans'
import { onKeyDown } from '~/logic/pali-keyboard'
import { getKeyboardMappingStr } from '~/logic/pali-keyboard-help'
import { armOsInsertSuppress, installOsInsertSuppress } from '~/logic/os-insert-suppress'
import { getZenLocalStorage } from '~/logic/zen-storage'

const appVersion = __APP_VERSION__
const appUpdated = __APP_UPDATED__

const DRAFT_STORAGE_KEY = 'zenEditorDraft'
const PAGES_STORAGE_KEY = 'zenEditorPages'
const SAVE_DRAFT_PREF_KEY = 'zenEditorSaveDraft'
const FONT_SIZE_STORAGE_KEY = 'zenEditorFontSize'
const EDITOR_WIDTH_STORAGE_KEY = 'zenEditorWidth'
const CHAR_TOOLBAR_PREF_KEY = 'zenEditorCharToolbar'
const FONT_SIZE_DEFAULT = 16
const FONT_SIZE_MIN = 12
const FONT_SIZE_MAX = 40
const EDITOR_WIDTH_DEFAULT = 672
const EDITOR_WIDTH_MIN = 320
const EDITOR_WIDTH_MAX = 1400
const EDITOR_WIDTH_STEP = 1
const CHAR_RAIL_WIDTH = 56
const CHAR_RAIL_WIDTH_MD = 64
const PINNED_HELPER_WIDTH = 320
const PINNED_HELPER_TOP_GAP = 16

interface ZenPage {
  id: string
  name: string
  content: string
}

interface ZenPagesState {
  pages: ZenPage[]
  activePageId: string
}

function createPageId() {
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function createPage(name: string, content = ''): ZenPage {
  return { id: createPageId(), name, content }
}

function defaultPagesState(): ZenPagesState {
  const page = createPage('Page 1')
  return { pages: [page], activePageId: page.id }
}

const pages = ref<ZenPage[]>(defaultPagesState().pages)
const activePageId = ref(pages.value[0].id)
const draftReady = ref(false)
/** Persist editor text across sessions. Defaults on. */
const saveDraftEnabled = ref(true)
/** Writing area font size in px. Defaults to 16. */
const fontSize = ref(FONT_SIZE_DEFAULT)
/** Writing column max width in px. Defaults to 672 (former max-w-2xl). */
const editorWidth = ref(EDITOR_WIDTH_DEFAULT)
const editingWidth = ref(false)
const widthDraft = ref('')
const widthInputRef = ref<HTMLInputElement | null>(null)
/** Character toolbar visibility. Defaults on. */
const showCharToolbar = ref(true)
const textareaRef = ref<HTMLTextAreaElement | null>(null)
const headerRef = ref<HTMLElement | null>(null)
const tabsRef = ref<HTMLElement | null>(null)
const headerHeight = ref(typeof window !== 'undefined' && window.innerWidth < 1024 ? 126 : 80)
const headerBottom = ref(typeof window !== 'undefined' && window.innerWidth < 1024 ? 126 : 80)
const isMdUp = ref(typeof window !== 'undefined' && window.innerWidth >= 768)
/** Desktop page-tab strip height. Measured so closing the character toolbar cannot tuck the editor under the tabs. */
const tabsHeight = ref(58)
const showHelp = ref(false)
const showToast = ref(false)
const toastMessage = ref('Copied to clipboard')
const toastOk = ref(true)
let toastTimer: ReturnType<typeof setTimeout> | undefined
const isScrolled = ref(false)
const isFullscreen = ref(false)
const isPinned = ref(false)
/** Editor-only ITRANS preference; independent of popup `isItransEnabled`. Defaults on. */
const isItransEnabled = ref(true)

const renamingPageId = ref<string | null>(null)
const renameDraft = ref('')
const renameInputEls = new Map<string, HTMLInputElement>()

const activePage = computed(() =>
  pages.value.find(p => p.id === activePageId.value) ?? pages.value[0],
)

const mainMaxWidth = computed(() => Math.max(editorWidth.value + 48, 896))
const desktopContentOffset = computed(() => headerHeight.value + tabsHeight.value)
const pinnedHelperTop = computed(() => desktopContentOffset.value + PINNED_HELPER_TOP_GAP)
const railTop = computed(() => (isMdUp.value ? desktopContentOffset.value : headerBottom.value))
const charRailWidth = computed(() => (isMdUp.value ? CHAR_RAIL_WIDTH_MD : CHAR_RAIL_WIDTH))
const viewportWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1280)
const rightInset = computed(() => {
  let inset = 0
  if (showCharToolbar.value)
    inset += charRailWidth.value
  if (isPinned.value && isMdUp.value)
    inset += PINNED_HELPER_WIDTH
  return inset
})
/**
 * Desktop + character rail only: inset both sides equally so the writing
 * column stays on the viewport midline. Skip when that would shrink the
 * column, or when the pinned helper already occupies the right side.
 */
const useSymmetricRailInset = computed(() =>
  showCharToolbar.value
  && isMdUp.value
  && !isPinned.value
  && viewportWidth.value - 2 * charRailWidth.value >= mainMaxWidth.value,
)
const contentInsetStyle = computed(() => {
  if (!useSymmetricRailInset.value)
    return undefined
  const inset = `${charRailWidth.value}px`
  return { paddingLeft: inset, paddingRight: inset }
})
const mainStyle = computed(() => {
  const style: Record<string, string> = {}
  if (!useSymmetricRailInset.value && rightInset.value)
    style.marginRight = `${rightInset.value}px`
  if (!isPinned.value)
    style.maxWidth = `${mainMaxWidth.value}px`
  return style
})
const footerInsetStyle = computed(() => {
  if (useSymmetricRailInset.value) {
    const pad = `${charRailWidth.value + 16}px`
    return { paddingLeft: pad, paddingRight: pad }
  }
  if (rightInset.value)
    return { paddingRight: `${rightInset.value + 16}px` }
  return undefined
})

const text = computed({
  get: () => activePage.value?.content ?? '',
  set: (value: string) => {
    const page = pages.value.find(p => p.id === activePageId.value)
    if (page)
      page.content = value
  },
})

function pagesState(): ZenPagesState {
  return {
    pages: pages.value.map(p => ({ ...p })),
    activePageId: activePageId.value,
  }
}

const persistPages = useDebounceFn(async () => {
  if (!saveDraftEnabled.value)
    return
  const storage = await getZenLocalStorage()
  await storage.set({ [PAGES_STORAGE_KEY]: pagesState() })
  await storage.remove(DRAFT_STORAGE_KEY)
}, 300)

watch([pages, activePageId], () => {
  if (!draftReady.value || !saveDraftEnabled.value)
    return
  persistPages()
}, { deep: true })

watch(saveDraftEnabled, async (enabled) => {
  if (!draftReady.value)
    return
  const storage = await getZenLocalStorage()
  await storage.set({ [SAVE_DRAFT_PREF_KEY]: enabled })
  if (enabled)
    await storage.set({ [PAGES_STORAGE_KEY]: pagesState() })
  else
    await storage.remove([PAGES_STORAGE_KEY, DRAFT_STORAGE_KEY])
})

watch(fontSize, async (size) => {
  if (!draftReady.value)
    return
  const storage = await getZenLocalStorage()
  await storage.set({ [FONT_SIZE_STORAGE_KEY]: size })
  nextTick(syncTextareaHeight)
})

watch(editorWidth, async (width) => {
  if (!draftReady.value)
    return
  const storage = await getZenLocalStorage()
  await storage.set({ [EDITOR_WIDTH_STORAGE_KEY]: width })
  nextTick(syncTextareaHeight)
})

watch(activePageId, () => {
  nextTick(syncTextareaHeight)
})

watch(showCharToolbar, async (visible) => {
  if (!draftReady.value)
    return
  const storage = await getZenLocalStorage()
  await storage.set({ [CHAR_TOOLBAR_PREF_KEY]: visible })
  nextTick(syncTextareaHeight)
})

function clampFontSize(size: number) {
  return Math.min(FONT_SIZE_MAX, Math.max(FONT_SIZE_MIN, size))
}

function adjustFontSize(delta: number) {
  fontSize.value = clampFontSize(fontSize.value + delta)
}

function clampEditorWidth(width: number) {
  return Math.min(EDITOR_WIDTH_MAX, Math.max(EDITOR_WIDTH_MIN, Math.round(width)))
}

function adjustEditorWidth(delta: number) {
  editorWidth.value = clampEditorWidth(editorWidth.value + delta)
}

function startEditWidth() {
  widthDraft.value = String(editorWidth.value)
  editingWidth.value = true
  nextTick(() => {
    const input = widthInputRef.value
    if (!input)
      return
    input.focus()
    input.select()
  })
}

function commitEditWidth() {
  if (!editingWidth.value)
    return
  const parsed = Number.parseInt(widthDraft.value.replace(/[^\d]/g, ''), 10)
  if (!Number.isNaN(parsed))
    editorWidth.value = clampEditorWidth(parsed)
  editingWidth.value = false
}

function cancelEditWidth() {
  editingWidth.value = false
}

function setRenameInputRef(el: unknown, pageId: string) {
  if (el instanceof HTMLInputElement)
    renameInputEls.set(pageId, el)
  else
    renameInputEls.delete(pageId)
}

function switchPage(pageId: string) {
  if (pageId === activePageId.value || renamingPageId.value)
    return
  activePageId.value = pageId
  nextTick(() => textareaRef.value?.focus())
}

function addPage() {
  const n = pages.value.length + 1
  const page = createPage(`Page ${n}`)
  pages.value.push(page)
  activePageId.value = page.id
  nextTick(() => {
    textareaRef.value?.focus()
    startRename(page)
  })
}

function deletePage(pageId: string) {
  if (pages.value.length <= 1)
    return
  const page = pages.value.find(p => p.id === pageId)
  if (!page)
    return
  if (page.content.trim() && !confirm(`Delete “${page.name}”?`))
    return
  const idx = pages.value.findIndex(p => p.id === pageId)
  pages.value.splice(idx, 1)
  if (activePageId.value === pageId)
    activePageId.value = pages.value[Math.max(0, idx - 1)].id
  if (renamingPageId.value === pageId)
    cancelRename()
}

function startRename(page: ZenPage) {
  renamingPageId.value = page.id
  renameDraft.value = page.name
  nextTick(() => {
    const input = renameInputEls.get(page.id)
    if (!input)
      return
    input.focus()
    input.select()
  })
}

function commitRename() {
  const id = renamingPageId.value
  if (!id)
    return
  const page = pages.value.find(p => p.id === id)
  const name = renameDraft.value.trim() || page?.name || 'Untitled'
  if (page)
    page.name = name.slice(0, 40)
  renamingPageId.value = null
}

function cancelRename() {
  renamingPageId.value = null
}

function hydrateFromStorage(rawPages: unknown, legacyDraft: unknown) {
  if (rawPages && typeof rawPages === 'object' && Array.isArray((rawPages as ZenPagesState).pages)) {
    const state = rawPages as ZenPagesState
    const cleaned = state.pages
      .filter(p => p && typeof p.id === 'string' && typeof p.name === 'string')
      .map(p => ({
        id: p.id,
        name: p.name || 'Untitled',
        content: typeof p.content === 'string' ? p.content : '',
      }))
    if (cleaned.length) {
      pages.value = cleaned
      activePageId.value = cleaned.some(p => p.id === state.activePageId)
        ? state.activePageId
        : cleaned[0].id
      return
    }
  }

  // Migrate legacy single-string draft into Page 1
  if (typeof legacyDraft === 'string' && legacyDraft) {
    const fallback = defaultPagesState()
    fallback.pages[0].content = legacyDraft
    pages.value = fallback.pages
    activePageId.value = fallback.activePageId
  }
}

function toggleItrans() {
  isItransEnabled.value = !isItransEnabled.value
  if (!isItransEnabled.value)
    resetItransBuffer()
}

function toggleKeyboardHelper() {
  if (isMdUp.value) {
    isPinned.value = !isPinned.value
    if (isPinned.value)
      showHelp.value = false
    return
  }
  showHelp.value = !showHelp.value
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().then(() => {
      isFullscreen.value = true
    }).catch((err) => {
      console.error(`Error attempting to enable full-screen mode: ${err.message}`)
    })
  }
  else {
    if (document.exitFullscreen) {
      document.exitFullscreen().then(() => {
        isFullscreen.value = false
      })
    }
  }
}

// Track full screen changes (e.g. if user presses Esc)
if (typeof document !== 'undefined') {
  document.addEventListener('fullscreenchange', () => {
    isFullscreen.value = !!document.fullscreenElement
  })
}

const keyboardHelpContent = computed(() => getKeyboardMappingStr())

const charGroups = {
  vowels: ['ā', 'ī', 'ū', 'Ā', 'Ī', 'Ū'],
  nasals: ['ñ', 'ṅ', 'ṇ', 'ṁ', 'ṃ', 'Ñ', 'Ṅ', 'Ṇ', 'Ṁ', 'Ṃ'],
  retroflex: ['ḍ', 'ḷ', 'ṭ', 'Ḍ', 'Ḷ', 'Ṭ'],
}

function handleScroll() {
  isScrolled.value = window.scrollY > 20
  syncHeaderHeight()
}

function syncHeaderHeight() {
  const el = headerRef.value
  if (!el)
    return
  headerHeight.value = el.offsetHeight
  headerBottom.value = Math.max(0, el.getBoundingClientRect().bottom)
}

function syncTabsHeight() {
  const height = tabsRef.value?.offsetHeight
  if (height)
    tabsHeight.value = height
}

function syncViewportFlags() {
  isMdUp.value = window.innerWidth >= 768
  viewportWidth.value = window.innerWidth
}

let headerObserver: ResizeObserver | undefined
let tabsObserver: ResizeObserver | undefined

function syncTextareaHeight() {
  const el = textareaRef.value
  if (!el)
    return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

let applyingItransInput = false

function insertChar(char: string, backspace = 0) {
  const el = textareaRef.value
  if (!el) return

  const start = el.selectionStart
  const end = el.selectionEnd
  const content = el.value
  const replaceFrom = Math.max(0, start - backspace)

  // Robust insertion using selection indices
  text.value = content.substring(0, replaceFrom) + char + content.substring(end)
  el.value = text.value

  // Maintain focus and update caret position
  const nextPos = replaceFrom + char.length
  el.setSelectionRange(nextPos, nextPos)
  setTimeout(() => {
    el.focus()
    el.setSelectionRange(nextPos, nextPos)
    syncTextareaHeight()
  }, 0)
}

function commitEditorItrans(extra = '') {
  const el = textareaRef.value
  if (!el || el.selectionStart !== el.selectionEnd)
    return false
  const commit = matchItransSuffix(el.value.slice(0, el.selectionStart) + extra)
  if (!commit)
    return false
  const backspace = Math.max(0, commit.backspace - extra.length)
  applyingItransInput = true
  try {
    insertChar(commit.char, backspace)
  }
  finally {
    applyingItransInput = false
  }
  return true
}

function handleKeydown(event: KeyboardEvent) {
  const char = onKeyDown(event)
  if (char) {
    resetItransBuffer()
    insertChar(char)
    armOsInsertSuppress()
    return
  }

  if (!isItransEnabled.value)
    return

  if (shouldSkipItransKeyDown(event))
    return

  const commit = onItransKeyDown(event)
  if (commit)
    insertChar(commit.char, commit.backspace)
}

function handleBeforeInput(event: InputEvent) {
  if (!isItransEnabled.value || applyingItransInput)
    return
  if (shouldSkipItransInput(event))
    return
  if (event.inputType && event.inputType !== 'insertText')
    return
  const data = event.data
  if (!data)
    return
  const el = textareaRef.value
  if (!el || el.selectionStart !== el.selectionEnd)
    return
  if (!matchItransSuffix(el.value.slice(0, el.selectionStart) + data))
    return
  event.preventDefault()
  commitEditorItrans(data)
}

function handleInput(event: Event) {
  syncTextareaHeight()
  if (!isItransEnabled.value || applyingItransInput)
    return
  if (shouldSkipItransInput(event as InputEvent))
    return
  commitEditorItrans()
}

function handleCompositionEnd() {
  if (!isItransEnabled.value || applyingItransInput)
    return
  commitEditorItrans()
}

function helperInsertButton(event: MouseEvent) {
  const target = event.target as HTMLElement
  return target.closest('.pk-insert-btn, .pk-quick-char') as HTMLElement | null
}

function handleHelperMouseDown(event: MouseEvent) {
  if (helperInsertButton(event)?.dataset.char)
    event.preventDefault()
}

function handleHelperClick(event: MouseEvent) {
  const char = helperInsertButton(event)?.dataset.char
  if (char)
    insertChar(char)
}

function showCopyToast(message: string, ok: boolean) {
  toastMessage.value = message
  toastOk.value = ok
  showToast.value = true
  if (toastTimer)
    clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    showToast.value = false
  }, 2000)
}

function fallbackCopy(value: string) {
  const el = textareaRef.value
  if (el) {
    const start = el.selectionStart
    const end = el.selectionEnd
    el.focus()
    el.select()
    const ok = document.execCommand('copy')
    el.setSelectionRange(start, end)
    if (ok)
      return true
  }

  const helper = document.createElement('textarea')
  helper.value = value
  helper.setAttribute('readonly', '')
  helper.style.position = 'fixed'
  helper.style.left = '-9999px'
  document.body.appendChild(helper)
  helper.select()
  const ok = document.execCommand('copy')
  document.body.removeChild(helper)
  return ok
}

async function copyToClipboard() {
  const value = text.value
  if (!value) {
    showCopyToast('Nothing to copy', false)
    return
  }

  let ok = false
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
      ok = true
    }
  }
  catch {
    ok = false
  }

  if (!ok)
    ok = fallbackCopy(value)

  showCopyToast(ok ? 'Copied to clipboard' : 'Copy failed', ok)
}

function clearText() {
  if (text.value && confirm('Clear all text on this page?')) {
    text.value = ''
    nextTick(() => {
      syncTextareaHeight()
      textareaRef.value?.focus()
    })
  }
}

onMounted(async () => {
  installOsInsertSuppress(document)
  const storage = await getZenLocalStorage()
  const res = await storage.get([
    DRAFT_STORAGE_KEY,
    PAGES_STORAGE_KEY,
    SAVE_DRAFT_PREF_KEY,
    FONT_SIZE_STORAGE_KEY,
    EDITOR_WIDTH_STORAGE_KEY,
    CHAR_TOOLBAR_PREF_KEY,
  ])
  if (typeof res[SAVE_DRAFT_PREF_KEY] === 'boolean')
    saveDraftEnabled.value = res[SAVE_DRAFT_PREF_KEY]
  if (typeof res[FONT_SIZE_STORAGE_KEY] === 'number')
    fontSize.value = clampFontSize(res[FONT_SIZE_STORAGE_KEY])
  if (typeof res[EDITOR_WIDTH_STORAGE_KEY] === 'number')
    editorWidth.value = clampEditorWidth(res[EDITOR_WIDTH_STORAGE_KEY])
  if (typeof res[CHAR_TOOLBAR_PREF_KEY] === 'boolean')
    showCharToolbar.value = res[CHAR_TOOLBAR_PREF_KEY]
  // Only restore if saving is on and the user hasn't already started typing while storage loads.
  if (saveDraftEnabled.value && !text.value)
    hydrateFromStorage(res[PAGES_STORAGE_KEY], res[DRAFT_STORAGE_KEY])
  draftReady.value = true
  textareaRef.value?.focus()
  nextTick(() => {
    syncTextareaHeight()
    syncHeaderHeight()
    syncTabsHeight()
    syncViewportFlags()
  })
  window.addEventListener('scroll', handleScroll)
  window.addEventListener('resize', syncTextareaHeight)
  window.addEventListener('resize', syncHeaderHeight)
  window.addEventListener('resize', syncTabsHeight)
  window.addEventListener('resize', syncViewportFlags)
  if (typeof ResizeObserver !== 'undefined') {
    if (headerRef.value) {
      headerObserver = new ResizeObserver(syncHeaderHeight)
      headerObserver.observe(headerRef.value)
    }
    if (tabsRef.value) {
      tabsObserver = new ResizeObserver(syncTabsHeight)
      tabsObserver.observe(tabsRef.value)
    }
  }
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('resize', syncTextareaHeight)
  window.removeEventListener('resize', syncHeaderHeight)
  window.removeEventListener('resize', syncTabsHeight)
  window.removeEventListener('resize', syncViewportFlags)
  headerObserver?.disconnect()
  tabsObserver?.disconnect()
  if (draftReady.value && saveDraftEnabled.value) {
    getZenLocalStorage().then(storage =>
      storage.set({ [PAGES_STORAGE_KEY]: pagesState() }),
    )
  }
})
</script>

<style>
/* Reset & Modern Base */
html,
body {
  margin: 0;
  padding: 0;
  background-color: #FAF9F6;
  overscroll-behavior-y: none;
}

.zen-main {
  padding-top: 16px;
}

.zen-char-rail {
  top: var(--zen-rail-top);
  width: var(--zen-char-rail);
}

@media (min-width: 768px) {
  .zen-page-tabs {
    top: var(--zen-header-height);
  }

  .zen-main {
    padding-top: var(--zen-desktop-offset);
  }
}

/*
  Windi `selection:text-*` without a matching `selection:bg-*` makes Blink/WebKit
  paint a transparent selection highlight — looks like select is broken.
  Keep both color and background here (arbitrary opacity utilities are unreliable).
*/
textarea::selection,
::selection {
  background-color: rgba(228, 155, 15, 0.35);
  color: #2D3436;
}

textarea::-moz-selection,
::-moz-selection {
  background-color: rgba(228, 155, 15, 0.35);
  color: #2D3436;
}

/* Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.6s cubic-bezier(0.16, 1, 0.3, 1);
}

.slide-up-enter-from,
.slide-up-leave-to {
  transform: translate(-50%, 100%);
  opacity: 0;
}

@keyframes slide-left {
  from {
    transform: translateX(100%);
    opacity: 0;
  }

  to {
    transform: translateX(0);
    opacity: 1;
  }
}

.animate-slide-left {
  animation: slide-left 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

/* Custom Scrollbar */
.custom-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: #E5E7EB transparent;
}

.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
  background: transparent;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #E5E7EB;
  border-radius: 10px;
}

.custom-scrollbar::-webkit-scrollbar-corner {
  background: transparent;
}

/* Typography */
.font-sans {
  font-family: 'Inter', -apple-system, blinkmacsystemfont, 'Segoe UI', roboto, sans-serif;
}

.font-serif {
  font-family: 'Garamond', 'Georgia', serif;
}

/* Help UI Styling */
.pk-help-title {
  font-size: 10px;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: #D1D5DB;
  margin: 32px 0 12px 4px;
}

.pk-help-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 8px;
  border-bottom: 1px solid #F9FAFB;
  border-radius: 12px;
  transition: background 0.2s;
}

.pk-help-row:hover {
  background: #E49B0F05;
}

.pk-help-char {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.pk-help-glyph {
  font-family: Garamond, Georgia, serif;
  font-size: 1.125rem;
  color: #1F2937;
}

.pk-help-keys {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  text-align: right;
}

.pk-help-keys code {
  display: block;
  max-width: 100%;
  font-size: 11px;
  color: #9CA3AF;
  font-weight: 500;
  line-height: 1.7;
  white-space: normal;
}

.pk-help-keys-secondary {
  margin-top: 2px;
  font-size: 8px !important;
  opacity: 0.4;
}

.pk-help-row kbd {
  display: inline-block;
  background: #F3F4F6;
  padding: 2px 6px;
  border-radius: 6px;
  font-family: inherit;
  color: #4B5563;
  font-weight: 700;
  font-size: 11px;
  white-space: nowrap;
}

.pk-help-row .opacity-40 {
  opacity: 0.4;
}

.pk-quick-bar-title {
  font-size: 10px;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.15em;
  color: #E49B0F;
  margin-top: 1rem;
}

.pk-quick-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.pk-quick-char {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border: 1px solid #F3F4F6;
  border-radius: 12px;
  font-family: Garamond, Georgia, serif;
  font-size: 20px;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  color: #374151;
}

.pk-quick-char:hover {
  background: #E49B0F;
  color: white;
  border-color: #E49B0F;
  transform: translateY(-2px) scale(1.1);
  box-shadow: 0 4px 15px rgba(228, 155, 15, 0.25);
}

.pk-insert-btn {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: #E49B0F10;
  color: #E49B0F;
  font-weight: bold;
  font-size: 14px;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  border: 1px solid transparent;
  cursor: pointer;
}

.pk-insert-btn:hover {
  background: #E49B0F;
  color: white;
  transform: scale(1.15) rotate(90deg);
  border-color: #E49B0F;
}

@media (max-width: 768px) {
  textarea {
    line-height: 2 !important;
  }
}
</style>
