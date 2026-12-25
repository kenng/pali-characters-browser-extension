import { armOsInsertSuppress, installOsInsertSuppress } from './os-insert-suppress'
import { onItransKeyDown, resetItransBuffer } from './itrans'
import { onKeyDown } from './pali-keyboard'
import {
  getText,
  insertIntoContentEditable,
  isContentEditableInsert,
  isFormElem,
  replaceBeforeCaret,
  setCaret,
  setText,
} from './text-helper'

let osSuppressInstalled = false
let itransEnabled = true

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

  const commit = onItransKeyDown(event)
  if (commit) {
    insertCharToActive(commit.char, commit.backspace)
    ev.stopPropagation()
  }
}

function docAddKeydownListener() {
  document.removeEventListener(
    'keydown',
    keyDownHandler,
    { capture: true },
  )
  document.addEventListener(
    'keydown',
    keyDownHandler,
    { capture: true },
  )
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
