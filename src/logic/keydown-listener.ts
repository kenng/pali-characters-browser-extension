import { armOsInsertSuppress, installOsInsertSuppress } from './os-insert-suppress'
import {
  matchItransSuffix,
  onItransKeyDown,
  resetItransBuffer,
  shouldSkipItransInput,
  shouldSkipItransKeyDown,
} from './itrans'
import { onKeyDown } from './pali-keyboard'
import {
  getText,
  getTextBeforeCaret,
  insertIntoContentEditable,
  isContentEditableInsert,
  isFormElem,
  replaceBeforeCaret,
  selectionEditingHost,
  setCaret,
  setText,
} from './text-helper'

let osSuppressInstalled = false
let itransEnabled = true
let applyingItransInput = false

export function setItransEnabled(enabled: boolean) {
  itransEnabled = enabled
  if (!enabled)
    resetItransBuffer()
}

export function isItransEnabled(): boolean {
  return itransEnabled
}

export function insertCharToActive(char: string, backspace = 0) {
  const elem = document.activeElement
  if (elem && isFormElem(elem)) {
    const out = backspace > 0
      ? replaceBeforeCaret(elem, backspace, char)
      : getText(elem, char)
    if (out.pos > -1) {
      setText(elem, out.output)
      setCaret(elem, out.pos + char.length)
      elem.dispatchEvent(
        new Event('input', { bubbles: true }),
      )
    }
    return
  }

  if (isContentEditableInsert())
    insertIntoContentEditable(char, backspace)
}

function keyDownHandler(ev: Event) {
  const event = ev as KeyboardEvent
  const letter = onKeyDown(event)
  if (letter) {
    resetItransBuffer()
    insertCharToActive(letter)
    // Block macOS Option glyph (e.g. ¬ after Opt+L → ḷ)
    armOsInsertSuppress()

    // this will stop propagate to additional event listener
    // e.g. some editor use ctrl-a to select-a. If allows to
    // propagate, when user type ctrl+alt+a and app return
    // 'ā', subsequently the whole text will be selected by
    // ctrl-a of the editor.
    ev.stopPropagation()
    return
  }

  if (!itransEnabled)
    return

  if (shouldSkipItransKeyDown(event))
    return

  const commit = onItransKeyDown(event)
  if (commit) {
    insertCharToActive(commit.char, commit.backspace)
    ev.stopPropagation()
  }
}

function itransTarget(ev: Event): Element | null {
  const target = ev.target
  if (target instanceof Element && (isFormElem(target) || (target instanceof HTMLElement && target.isContentEditable)))
    return target
  const host = selectionEditingHost()
  if (host)
    return host
  const active = document.activeElement
  if (active instanceof Element && (isFormElem(active) || (active instanceof HTMLElement && active.isContentEditable)))
    return active
  return null
}

function commitItransFromField(elem: Element, extra = '') {
  const before = getTextBeforeCaret(elem)
  if (before == null)
    return false
  const commit = matchItransSuffix(before + extra)
  if (!commit)
    return false
  const alreadyInserted = extra.length
  const backspace = Math.max(0, commit.backspace - alreadyInserted)
  applyingItransInput = true
  try {
    insertCharToActive(commit.char, backspace)
  }
  finally {
    applyingItransInput = false
  }
  return true
}

function beforeInputHandler(ev: Event) {
  if (!itransEnabled || applyingItransInput)
    return
  const event = ev as InputEvent
  if (shouldSkipItransInput(event))
    return
  if (event.inputType && event.inputType !== 'insertText')
    return
  const data = event.data
  if (!data)
    return
  const elem = itransTarget(event)
  if (!elem)
    return
  const before = getTextBeforeCaret(elem)
  if (before == null)
    return
  if (!matchItransSuffix(before + data))
    return
  event.preventDefault()
  commitItransFromField(elem, data)
}

function inputHandler(ev: Event) {
  if (!itransEnabled || applyingItransInput)
    return
  const event = ev as InputEvent
  if (shouldSkipItransInput(event))
    return
  const elem = itransTarget(event)
  if (!elem)
    return
  commitItransFromField(elem)
}

function compositionEndHandler(ev: Event) {
  if (!itransEnabled || applyingItransInput)
    return
  const elem = itransTarget(ev)
  if (!elem)
    return
  commitItransFromField(elem)
}

function docAddKeydownListener() {
  document.removeEventListener('keydown', keyDownHandler, { capture: true })
  document.addEventListener('keydown', keyDownHandler, { capture: true })
  document.removeEventListener('beforeinput', beforeInputHandler, { capture: true })
  document.addEventListener('beforeinput', beforeInputHandler, { capture: true })
  document.removeEventListener('input', inputHandler, { capture: true })
  document.addEventListener('input', inputHandler, { capture: true })
  document.removeEventListener('compositionend', compositionEndHandler, { capture: true })
  document.addEventListener('compositionend', compositionEndHandler, { capture: true })
}

export default function initPaliInput() {
  if (document.readyState === 'complete') {
    // eslint-disable-next-line no-console
    console.log('pali-ext: doc completed')
    if (!osSuppressInstalled) {
      installOsInsertSuppress(document)
      osSuppressInstalled = true
    }
    // One document-level listener only. Binding the same handler on each
    // field would run ITRANS twice, so a single "i" would commit as "ii" → ī.
    docAddKeydownListener()
  }
  else {
    window.addEventListener('load', () => {
      if (document.readyState === 'complete') initPaliInput()
    })
  }
}
