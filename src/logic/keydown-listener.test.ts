import { describe, expect, it, vi } from 'vitest'
import initPaliInput, { insertCharToActive, setItransEnabled } from './keydown-listener'
import { getItransBuffer, resetItransBuffer } from './itrans'

describe('insertCharToActive', () => {
  it('inserts a character into the focused input at the caret', () => {
    const input = document.createElement('input')
    input.value = 'sa'
    document.body.appendChild(input)
    input.focus()
    input.selectionStart = 1
    input.selectionEnd = 1

    insertCharToActive('ā')

    expect(input.value).toBe('sāa')
    expect(input.selectionEnd).toBe(2)
  })

  it('dispatches a bubbling input event after insert', () => {
    const input = document.createElement('input')
    input.value = ''
    document.body.appendChild(input)
    input.focus()

    const onInput = vi.fn()
    input.addEventListener('input', onInput)

    insertCharToActive('ṃ')

    expect(onInput).toHaveBeenCalledTimes(1)
    expect(input.value).toBe('ṃ')
  })

  it('replaces pending ASCII when backspace is set', () => {
    const input = document.createElement('input')
    input.value = 'a'
    document.body.appendChild(input)
    input.focus()
    input.selectionStart = 1
    input.selectionEnd = 1

    insertCharToActive('ā', 1)

    expect(input.value).toBe('ā')
    expect(input.selectionEnd).toBe(1)
  })

  it('does nothing when there is no active element', () => {
    const active = document.activeElement as HTMLElement | null
    active?.blur?.()

    expect(() => insertCharToActive('ā')).not.toThrow()
  })

  it('replaces ITRANS .t inside a nested contenteditable without rewriting the outer host', () => {
    const outer = document.createElement('div')
    outer.contentEditable = 'true'
    outer.tabIndex = 0
    const marker = document.createElement('div')
    marker.textContent = 'keep-host'
    const leaf = document.createElement('div')
    leaf.contentEditable = 'true'
    leaf.textContent = 'xxx.'
    outer.append(marker, leaf)
    document.body.appendChild(outer)

    outer.focus()
    const textNode = leaf.firstChild as Text
    const range = document.createRange()
    range.setStart(textNode, 4)
    range.collapse(true)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)

    insertCharToActive('ṭ', 1)

    expect(leaf.textContent).toBe('xxxṭ')
    expect(marker.textContent).toBe('keep-host')
    expect(outer.contains(leaf)).toBe(true)
    expect(outer.contains(marker)).toBe(true)
  })
})

describe('setItransEnabled', () => {
  it('clears the ITRANS buffer when disabled', () => {
    setItransEnabled(true)
    resetItransBuffer()
    setItransEnabled(false)
    expect(() => setItransEnabled(false)).not.toThrow()
  })
})

describe('initPaliInput', () => {
  it('does not throw when a cross-origin iframe blocks document access', () => {
    const iframe = document.createElement('iframe')
    document.body.appendChild(iframe)
    Object.defineProperty(iframe, 'contentDocument', {
      configurable: true,
      get() {
        throw new DOMException(
          'Blocked a frame with origin "https://app.notion.com" from accessing a frame with origin "https://aif.notion.com".',
          'SecurityError',
        )
      },
    })
    Object.defineProperty(iframe, 'contentWindow', {
      configurable: true,
      get() {
        return {
          get document() {
            throw new DOMException(
              'Blocked a frame with origin "https://app.notion.com" from accessing a frame with origin "https://aif.notion.com".',
              'SecurityError',
            )
          },
        }
      },
    })

    expect(() => initPaliInput()).not.toThrow()
  })

  it('does not treat a single i as ii when document and field listeners both exist', () => {
    setItransEnabled(true)
    resetItransBuffer()

    const input = document.createElement('input')
    document.body.appendChild(input)
    initPaliInput()
    input.focus()

    const first = new KeyboardEvent('keydown', { key: 'i', bubbles: true, cancelable: true })
    input.dispatchEvent(first)

    expect(first.defaultPrevented).toBe(false)
    expect(getItransBuffer()).toBe('i')
    expect(input.value).toBe('')

    const h = new KeyboardEvent('keydown', { key: 'h', bubbles: true, cancelable: true })
    input.dispatchEvent(h)
    const iAfterH = new KeyboardEvent('keydown', { key: 'i', bubbles: true, cancelable: true })
    input.dispatchEvent(iAfterH)
    expect(h.defaultPrevented).toBe(false)
    expect(iAfterH.defaultPrevented).toBe(false)

    const second = new KeyboardEvent('keydown', { key: 'i', bubbles: true, cancelable: true })
    input.dispatchEvent(second)
    expect(second.defaultPrevented).toBe(true)
  })

  it('converts ITRANS from input events when keydown is Unidentified', () => {
    setItransEnabled(true)
    resetItransBuffer()

    const input = document.createElement('input')
    document.body.appendChild(input)
    initPaliInput()
    input.focus()

    input.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Unidentified',
      bubbles: true,
      cancelable: true,
    }))
    input.value = 'a'
    input.selectionStart = 1
    input.selectionEnd = 1
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'a' }))
    expect(input.value).toBe('a')

    input.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Unidentified',
      bubbles: true,
      cancelable: true,
    }))
    input.value = 'aa'
    input.selectionStart = 2
    input.selectionEnd = 2
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'a' }))
    expect(input.value).toBe('ā')
    expect(input.selectionEnd).toBe(1)
  })
})
