// Widths and gaps are in standard keyboard units (1u = one letter key).
const key = (code, label, width = 1, gap = 0, symbol = '') => ({ code, label, width, gap, symbol })
const letters = row => [...row].map(letter => key(`Key${letter}`, letter))
const punctuation = (code, pair, width) => key(code, pair[0], width, 0, pair[1])

export const keyboardLayout = [
  [
    key('Escape', 'Esc'),
    ...Array.from({ length: 12 }, (_, i) => {
      const label = `F${i + 1}`
      const gap = i === 0 ? 1 : i % 4 === 0 ? 0.5 : 0
      return key(label, label, 1, gap)
    }),
    key('PrintScreen', 'PrtSc', 1, 0.5), key('ScrollLock', 'ScrLk'), key('Pause', 'Pause')
  ],
  [
    punctuation('Backquote', '`~'),
    ...[...'1234567890'].map((digit, i) => key(`Digit${digit}`, digit, 1, 0, '!@#$%^&*()'[i])),
    punctuation('Minus', '-_'), punctuation('Equal', '=+'), key('Backspace', 'Backspace', 2),
    key('Insert', 'Ins', 1, 0.5), key('Home', 'Home'), key('PageUp', 'PgUp')
  ],
  [
    key('Tab', 'Tab', 1.5), ...letters('QWERTYUIOP'),
    punctuation('BracketLeft', '[{'), punctuation('BracketRight', ']}'), punctuation('Backslash', '\\|', 1.5),
    key('Delete', 'Del', 1, 0.5), key('End', 'End'), key('PageDown', 'PgDn')
  ],
  [
    key('CapsLock', 'Caps Lock', 1.75), ...letters('ASDFGHJKL'),
    punctuation('Semicolon', ';:'), punctuation('Quote', `'"`), key('Enter', 'Enter', 2.25)
  ],
  [
    key('ShiftLeft', 'Shift', 2.25), ...letters('ZXCVBNM'),
    punctuation('Comma', ',<'), punctuation('Period', '.>'), punctuation('Slash', '/?'),
    key('ShiftRight', 'Shift', 2.75), key('ArrowUp', '↑', 1, 1.5)
  ],
  [
    key('ControlLeft', 'Ctrl', 1.25), key('MetaLeft', 'Win', 1.25), key('AltLeft', 'Alt', 1.25),
    key('Space', 'Space', 6.25), key('AltRight', 'Alt', 1.25), key('MetaRight', 'Win', 1.25),
    key('ContextMenu', 'Menu', 1.25), key('ControlRight', 'Ctrl', 1.25),
    key('ArrowLeft', '←', 1, 0.5), key('ArrowDown', '↓'), key('ArrowRight', '→')
  ]
]

const keysByCode = new Map(keyboardLayout.flat().map(key => [key.code, key]))
export const keyLabel = code => keysByCode.get(code)?.label || code

// Leave room for the key legend and up to two lines of text on the original cap.
export const fitsKeycap = (code, description) => description.length <= 7 * (keysByCode.get(code)?.width ?? 2)

function rowBubbles(keys, bindings, arrows) {
  const bubbles = []
  let end = 0
  for (const { code, gap, width } of keys) {
    const start = end + gap
    end = start + width
    const entries = bindings[code]?.notes
    if (!entries?.length) continue

    // The indicator panel fits two columns of two short arrow commands each.
    if (code.startsWith('Arrow') && arrows.length < 2 && entries.length <= 2 &&
        entries.every(entry => entry.short && entry.description.length <= 6)) {
      arrows.push({ code, entries })
      continue
    }
    bubbles.push({ code, entries, start, end, center: start + width / 2 })
  }

  // Borrow empty space beside a key, keeping the pointer on its center.
  for (const [i, bubble] of bubbles.entries()) {
    const long = bubble.entries.some(entry => !entry.short || entry.description.length > 14)
    const padding = long ? 1 : bubble.code.startsWith('Digit') ? 0 : 0.5
    bubble.start = Math.max(bubbles[i - 1]?.end ?? 0, bubble.start - padding)
    bubble.end = Math.min(bubbles[i + 1]?.start ?? 18.5, bubble.end + padding)
  }
  return bubbles
}

export function layoutForBindings(bindings) {
  const rows = keyboardLayout.map(keys => ({ keys, bubbles: [] }))
  const arrows = []
  if (!bindings) return { rows, arrows }

  // Physical keyboards can also record keys outside the TKL layout, such as Numpad1.
  const extra = Object.keys(bindings).filter(code => !keysByCode.has(code)).map(code => key(code, code, 2))
  for (let i = 0; i < extra.length; i += 9) {
    rows.push({ keys: extra.slice(i, i + 9), bubbles: [] })
  }

  for (const [i, row] of rows.entries()) {
    const above = rows[i - 1]?.bubbles
    for (const bubble of rowBubbles(row.keys, bindings, arrows)) {
      // Adjacent rows can share an existing band when their bubbles don't overlap.
      if (above?.length && above.every(other => other.end <= bubble.start || other.start >= bubble.end)) {
        above.push({ ...bubble, pointDown: true })
      } else {
        row.bubbles.push(bubble)
      }
    }
  }
  return { rows, arrows }
}

const modifierOrder = ['Ctrl', 'Shift', 'Alt', 'Win']
export const isModifier = code => modifierOrder.includes(keyLabel(code))

export function normalizeKeys(keys) {
  const modifiers = modifierOrder.map(label => keys.find(code => keyLabel(code) === label))
  const mainKey = keys.find(code => !isModifier(code))
  return [...modifiers, mainKey].filter(Boolean)
}
