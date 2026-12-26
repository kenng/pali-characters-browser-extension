export function cursor_position(element: Element) {
  if (isFormElem(element))
    return (element as HTMLTextAreaElement).selectionEnd

  let position = 0
  const isSupported = typeof window.getSelection !== 'undefined'
  if (isSupported) {
    const selection = window.getSelection()
    if (selection && selection.rangeCount !== 0) {
      const range = selection.getRangeAt(0)
      const preCaretRange = range.cloneRange()
      preCaretRange.selectNodeContents(element)
      preCaretRange.setEnd(range.endContainer, range.endOffset)
      position = preCaretRange.toString().length
    }
  }
  return position
}

export function isFormElem(elem: Element): boolean {
  if (elem.tagName === 'TEXTAREA' || elem.tagName === 'INPUT')
    return true

  return false
}

/** Collapsed caret text before the insertion point, or null if there is a selection. */
export function getTextBeforeCaret(elem: Element): string | null {
  if (isFormElem(elem)) {
    const field = elem as HTMLTextAreaElement
    if (field.selectionStart == null || field.selectionStart !== field.selectionEnd)
      return null
    return field.value.slice(0, field.selectionStart)
  }

  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0 || !sel.isCollapsed)
    return null

  const range = sel.getRangeAt(0)
  const host = selectionEditingHost() ?? (elem instanceof HTMLElement ? elem : null)
  if (!host)
    return null

  const pre = range.cloneRange()
  pre.selectNodeContents(host)
  pre.setEnd(range.startContainer, range.startOffset)
  return pre.toString()
}

function isEditingHost(elem: Element): boolean {
  if (!(elem instanceof HTMLElement))
    return false
  return elem.contentEditable === 'true' || elem.contentEditable === 'plaintext-only'
}

/** Innermost contenteditable host that contains the caret, if any. */
export function selectionEditingHost(): HTMLElement | null {
  const sel = window.getSelection()
  const node = sel?.anchorNode
  if (!node)
    return null

  let el: Element | null = node.nodeType === Node.ELEMENT_NODE
    ? node as Element
    : node.parentElement

  while (el) {
    if (isEditingHost(el))
      return el
    el = el.parentElement
  }
  return null
}

export function isContentEditableInsert(): boolean {
  if (selectionEditingHost())
    return true
  const active = document.activeElement
  return !!(active instanceof HTMLElement && active.isContentEditable && !isFormElem(active))
}

function getElemText(elem: Element): string {
  if (isFormElem(elem))
    return (elem as HTMLTextAreaElement).value

  return getTextNode(elem)?.textContent || ''
}

export function getText(
  elem: Element,
  letter: string,
): { pos: number; output: string } {
  const pos = cursor_position(elem)
  const str = getElemText(elem)
  if (pos === -1) return { pos, output: str }
  const output = [str.slice(0, pos), letter, str.slice(pos)].join('')
  return { pos, output }
}

/** Remove `backspace` chars before the caret, then insert `letter`. */
export function replaceBeforeCaret(
  elem: Element,
  backspace: number,
  letter: string,
): { pos: number; output: string } {
  const pos = cursor_position(elem)
  const str = getElemText(elem)
  if (pos < 0) return { pos, output: str }
  const start = Math.max(0, pos - backspace)
  const output = str.slice(0, start) + letter + str.slice(pos)
  return { pos: start, output }
}

export function setText(elem: Element, str: string) {
  if (isFormElem(elem)) {
    (elem as HTMLTextAreaElement).value = str
  }
  else {
    elem.innerHTML = str
  }
}

function getTextNode(elem: Element): Element | null {
  while (elem.lastChild) {
    if (elem.lastChild.nodeName === '#text')
      return elem.lastChild as Element

    elem = elem.lastChild as Element
  }

  return null
}

export function setCaret(elem: Element, pos: number) {
  // since we insert new letter, set the cursor to the last character
  if (isFormElem(elem)) {
    (elem as HTMLTextAreaElement).selectionEnd = pos
    return
  }
  const sel = window.getSelection()
  const textNode = getTextNode(elem)
  if (textNode) sel?.collapse(textNode, pos)
}

function nodeLength(node: Node): number {
  if (node.nodeType === Node.TEXT_NODE)
    return node.textContent?.length ?? 0
  return node.childNodes.length
}

function previousNode(node: Node, root: Node): Node | null {
  if (node === root)
    return null
  if (node.previousSibling) {
    let current: Node = node.previousSibling
    while (current.lastChild)
      current = current.lastChild
    return current
  }
  return node.parentNode
}

function stepBack(node: Node, offset: number, root: Node): { node: Node; offset: number } | null {
  if (node.nodeType === Node.TEXT_NODE && offset > 0)
    return { node, offset: offset - 1 }

  if (node.nodeType !== Node.TEXT_NODE && offset > 0) {
    let current: Node | null = node.childNodes[offset - 1] ?? null
    if (!current)
      return null
    while (current.lastChild)
      current = current.lastChild
    return { node: current, offset: nodeLength(current) }
  }

  const prev = previousNode(node, root)
  if (!prev)
    return null
  return { node: prev, offset: nodeLength(prev) }
}

function selectCharsBeforeCaret(sel: Selection, count: number) {
  if (count <= 0 || sel.rangeCount === 0)
    return

  const withModify = sel as Selection & {
    modify?: (alter: string, direction: string, granularity: string) => void
  }
  if (typeof withModify.modify === 'function') {
    for (let i = 0; i < count; i++)
      withModify.modify('extend', 'backward', 'character')
    return
  }

  const range = sel.getRangeAt(0)
  const host = selectionEditingHost() ?? range.startContainer
  let node: Node = range.startContainer
  let offset = range.startOffset
  for (let i = 0; i < count; i++) {
    const next = stepBack(node, offset, host)
    if (!next)
      break
    node = next.node
    offset = next.offset
  }

  const nextRange = document.createRange()
  nextRange.setStart(node, offset)
  nextRange.setEnd(range.startContainer, range.startOffset)
  sel.removeAllRanges()
  sel.addRange(nextRange)
}

/**
 * Insert into the focused contenteditable without rewriting innerHTML.
 * Nested editors such as Notion keep focus on an outer host; mutating that
 * host selects or clears the whole line.
 */
export function insertIntoContentEditable(char: string, backspace = 0): boolean {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0)
    return false

  if (!sel.isCollapsed)
    sel.collapseToEnd()

  if (backspace > 0)
    selectCharsBeforeCaret(sel, backspace)

  if (typeof document.execCommand === 'function' && document.execCommand('insertText', false, char))
    return true

  const range = sel.getRangeAt(0)
  range.deleteContents()
  const textNode = document.createTextNode(char)
  range.insertNode(textNode)
  range.setStartAfter(textNode)
  range.collapse(true)
  sel.removeAllRanges()
  sel.addRange(range)

  const host = selectionEditingHost() ?? document.activeElement
  host?.dispatchEvent(new InputEvent('input', {
    bubbles: true,
    cancelable: true,
    inputType: 'insertText',
    data: char,
  }))
  return true
}
