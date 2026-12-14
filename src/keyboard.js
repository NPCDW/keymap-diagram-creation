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

const labels = new Map(keyboardLayout.flat().map(({ code, label }) => [code, label]))
export const keyLabel = code => labels.get(code) || code

const modifierOrder = ['Ctrl', 'Shift', 'Alt', 'Win']
export const isModifier = code => modifierOrder.includes(keyLabel(code))

export function normalizeKeys(keys) {
  const modifiers = modifierOrder.map(label => keys.find(code => keyLabel(code) === label))
  const mainKey = keys.find(code => !isModifier(code))
  return [...modifiers, mainKey].filter(Boolean)
}
