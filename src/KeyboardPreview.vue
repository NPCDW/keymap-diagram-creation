<template>
  <div class="board-wrap" aria-label="87 键键盘">
    <div class="board" :class="{ recording, detailed }">
      <template v-for="(row, index) in layout.rows" :key="index">
        <div class="keyboard-row" :class="{ extra: index >= keyboardLayout.length }">
          <button
            v-for="key in row.keys"
            :id="print ? undefined : `key-${key.code}`"
            :key="key.code"
            type="button"
            :style="{ '--units': key.width, '--gap': key.gap, '--mobile-order': mobileOrder.get(key.code) }"
            class="key"
            :class="{
              accent: ['Escape', 'Enter'].includes(key.code) || key.code.startsWith('Arrow'),
              letter: key.code.startsWith('Key'),
              modifier: key.width > 1 && !key.symbol,
              marked: bindings[key.code],
              selected: selected.includes(key.code),
              down: down.includes(key.code)
            }"
            :aria-label="key.label"
            :aria-pressed="selected.includes(key.code)"
            :aria-description="bindings[key.code]?.title"
            @click="$emit('select', key.code)"
          >
            <span class="keycap">
              <span class="face">
                <span v-if="key.code === 'Space'" class="slashes" aria-hidden="true"><i></i><i></i><i></i></span>
                <span v-else-if="key.code.startsWith('Meta')" class="windows-logo"></span>
                <component :is="icons[key.code]" v-else-if="icons[key.code]" class="key-icon" />
                <template v-else>
                  <span v-if="key.symbol && !bindings[key.code]" class="symbol">{{ key.symbol }}</span>
                  <span class="key-label">{{ key.label }}<CornerDownLeft v-if="key.code === 'Enter'" /></span>
                </template>
                <span v-if="bindings[key.code]?.label" class="mapping">{{ bindings[key.code].label }}</span>
              </span>
            </span>
            <span v-if="!print && !detailed && bindings[key.code]" class="key-info">{{ bindings[key.code].title }}</span>
          </button>
          <ShortcutBubbles v-if="index === 3 && layout.arrows.length" :bubbles="layout.arrows" panel />
          <div v-else-if="index === 3" class="indicator-panel" aria-hidden="true">
            <div class="indicator-lights"><i></i><i></i><i></i></div>
            <div class="display">
              <i v-for="(height, i) in levels" :key="i" :style="{ height: `${height}%`, animationDelay: `-${i * 0.21}s` }"></i>
            </div>
          </div>
        </div>
        <ShortcutBubbles v-if="row.bubbles.length" :bubbles="row.bubbles" />
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { ArrowUp, ArrowRight, ArrowDown, ArrowLeft, CornerDownLeft, Menu } from '@lucide/vue'
import { fitsKeycap, keyboardLayout, keyLabel, layoutForBindings } from './keyboard'
import ShortcutBubbles from './ShortcutBubbles.vue'

const props = defineProps({
  shortcuts: { type: Array, required: true },
  detailed: Boolean,
  recording: Boolean,
  selected: { type: Array, default: () => [] },
  down: { type: Array, default: () => [] },
  print: Boolean
})
defineEmits(['select'])

const icons = { ArrowUp, ArrowRight, ArrowDown, ArrowLeft, ContextMenu: Menu }
// Keep letters together when the recording surface has room for ten keys per row.
const mobileOrder = new Map([
  'Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0',
  'KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP',
  'KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon',
  'KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash',
  'ShiftLeft ControlLeft MetaLeft AltLeft Space AltRight MetaRight ControlRight ShiftRight',
  'Tab Backquote Minus Equal BracketLeft BracketRight Backslash Quote Backspace Enter',
  'CapsLock ContextMenu ArrowLeft ArrowUp ArrowDown ArrowRight Home End PageUp PageDown',
  'Escape F1 F2 F3 F4 F5 F6 F7 F8 F9',
  'F10 F11 F12 PrintScreen ScrollLock Pause Insert Delete'
].join(' ').split(' ').map((code, index) => [code, index]))
const levels = [8, 12, 10, 18, 29, 44, 24, 16, 34, 65, 82, 52, 34, 22, 44, 58, 27, 12, 20, 36, 42, 22, 14, 10, 6]
const modifierIcons = { Ctrl: '⌃', Shift: '⇧', Alt: '⎇', Win: '⊞' }

const bindings = computed(() => {
  const result = Object.create(null)
  for (const { id, keys, description } of props.shortcuts) {
    const code = keys.at(-1)
    const names = keys.map(keyLabel)
    const chord = names.join(' + ')
    const title = `${chord} · ${description}`
    result[code] ??= { notes: [], title: '', count: 0 }
    const binding = result[code]
    binding.title += binding.count ? `\n${title}` : title
    binding.count++
    if (!props.detailed) {
      binding.label = binding.count > 1
        ? `${binding.count} 组`
        : names.slice(0, -1).map(name => modifierIcons[name]).join('') + description
    } else if (keys.length === 1 && fitsKeycap(code, description)) {
      binding.label = description
    } else {
      binding.notes.push({ id, chord, description, short: keys.length === 2 && names[1].length === 1 })
    }
  }
  return result
})
const layout = computed(() => layoutForBindings(props.detailed ? bindings.value : null))
</script>

<style scoped>
.board-wrap {
  container-type: inline-size;
  width: 100%;
  user-select: none;
}

.board {
  --unit: calc(97cqw / 18.5);
  position: relative;
  padding: 1.5cqw;
  border-radius: 1.85cqw;
  background: linear-gradient(155deg, #323337 0%, #222327 29%, #1c1d21 56%, #222326 100%);
  box-shadow:
    0 0 0 0.1cqw #08090a,
    inset 0 0.12cqw 0.08cqw #ffffff3d,
    inset 0 0 0 0.12cqw #ffffff19,
    inset 0 -0.16cqw 0.12cqw #0008,
    0 0.45cqw 0 -0.04cqw #111215,
    0 0.54cqw 0 0 #060706,
    0 0.75cqw 0.8cqw -0.66cqw var(--accent),
    0 1.6cqw 2.8cqw -1.65cqw var(--glow),
    0 1.1cqw 3cqw #000a;
}

.keyboard-row {
  display: flex;
  align-items: center;
  height: 5.05cqw;
}

.keyboard-row:first-child {
  height: 4.6cqw;
  margin-bottom: 0.85cqw;
}

.key {
  position: relative;
  flex: none;
  width: calc(var(--unit) * var(--units));
  margin-left: calc(var(--unit) * var(--gap));
  height: 100%;
  padding: 0.145cqw;
  border-radius: 0.79cqw;
  background: #0c0d0e;
  box-shadow: inset 0 0.16cqw 0.4cqw #000, 0 0.04cqw #ffffff18;
  color: #e4e5e8;
  font-weight: 530;
  font-size: 1.14cqw;
  line-height: 1.08;
  -webkit-tap-highlight-color: transparent;
}

.keycap {
  position: absolute;
  inset: 0.145cqw;
  border-radius: 0.63cqw;
  background: linear-gradient(115deg, #4b4d52, #292a2e 16%, #242529 80%, #141518);
  box-shadow: inset 0 0.08cqw 0.12cqw #ffffff26, inset 0 -0.09cqw 0.1cqw #0008, 0 0.12cqw 0.22cqw #0008;
  transition: transform 0.09s, filter 0.14s, box-shadow 0.14s;
  transform-origin: bottom;
}

.face {
  position: absolute;
  inset: 0.09cqw 0.25cqw 0.44cqw;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.17cqw;
  background: linear-gradient(157deg, #44464b, #38393e 50%, #35363b);
  border-radius: 0.5cqw;
  box-shadow: inset 0 0.07cqw 0.07cqw #ffffff38, inset 0.05cqw 0 0 #ffffff10,
    inset -0.05cqw -0.08cqw 0.09cqw #ffffff0c, 0 0.08cqw 0.09cqw #0005;
  text-shadow: 0 0.05cqw 0.09cqw #0008;
}

.modifier .face, :where(.keyboard-row:first-child) .key .face {
  background: linear-gradient(160deg, #3b3c41, #303136 75%);
}

.letter {
  font-size: 1.39cqw;
  font-weight: 560;
}

.symbol {
  color: #cbccd1;
  font-size: 1.04cqw;
}

.key-label, .key-icon {
  display: flex;
  align-items: center;
  gap: 0.73cqw;
}

.extra .key-label {
  max-width: 100%;
  font-size: 0.8em;
  overflow-wrap: anywhere;
  text-wrap: balance;
}

.key-label svg, .key-icon {
  width: 1.6cqw;
  height: 1.6cqw;
  stroke-width: 2.4;
}

.windows-logo {
  width: 1.25cqw;
  height: 1.25cqw;
  background: linear-gradient(currentColor 0 0) 0 0 / 46% 46% space;
  transform: perspective(3cqw) rotateY(-18deg);
}

.slashes {
  display: flex;
  gap: 0.21cqw;
  transform: skewX(-25deg);
  color: var(--accent);
}

.slashes i {
  width: 0.4cqw;
  height: 1.14cqw;
  background: currentColor;
}

.accent {
  font-weight: 680;
  color: #192009;
}

.key.accent .face {
  background: linear-gradient(151deg, color-mix(in srgb, var(--accent) 84%, white), var(--accent) 49%, color-mix(in srgb, var(--accent) 84%, #070807));
  box-shadow: inset 0 0.09cqw 0.1cqw #ffffff80, inset 0 0.3cqw 0.45cqw #ffffff17,
    inset 0 -0.11cqw 0.12cqw #08100080, 0 0 0.8cqw -0.15cqw var(--glow);
  text-shadow: none;
}

.key:hover .keycap {
  filter: brightness(1.17);
}

.key:active .keycap, .key.down .keycap {
  transform: translateY(0.16cqw) scale(0.975);
  filter: brightness(1.15);
}

.key.marked:not(.accent, .selected) .face {
  color: var(--accent);
  background: linear-gradient(150deg, color-mix(in srgb, var(--accent) 12%, #343538), #222426);
  box-shadow: inset 0 0 0 0.1cqw var(--glow);
}

.key.selected .face {
  background: linear-gradient(148deg, color-mix(in srgb, var(--accent) 84%, #fff), var(--accent) 57%, color-mix(in srgb, var(--accent) 76%, #121514));
  color: #16190b;
  text-shadow: none;
  box-shadow: inset 0 0 0 0.14cqw #fff9, 0 0 0.8cqw var(--glow), 0 0 1.8cqw -0.6cqw var(--accent);
}

.key.selected .face > * {
  color: inherit;
}

.key.selected .face::before {
  content: '';
  position: absolute;
  top: 8%;
  right: 8%;
  width: 0.41cqw;
  aspect-ratio: 1;
  border-radius: 50%;
  background: currentColor;
}

.mapping {
  display: -webkit-box;
  max-width: calc(100% - 0.55cqw);
  overflow: hidden;
  color: inherit;
  font-size: 0.93cqw;
  font-weight: 550;
  line-height: 1.15;
  text-align: center;
  word-break: break-word;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.detailed .mapping {
  max-width: calc(100% - 0.1cqw);
  font-size: 0.865cqw;
  letter-spacing: -0.03em;
  text-rendering: geometricPrecision;
  text-wrap: balance;
}

.detailed .key.marked:not(.accent, .selected) .mapping { color: #f0f1f3; }

.key-info {
  display: none;
  position: absolute;
  bottom: calc(100% + 5px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 1;
  width: max-content;
  max-width: min(28cqw, 290px);
  border-radius: 7px;
  border: 1px solid #424447;
  background: #17181b;
  color: #fafafa;
  font: 500 13px/1.6 'Geist Variable', sans-serif;
  white-space: pre-line;
  overflow-wrap: anywhere;
  text-align: left;
  padding: 6px 11px;
  pointer-events: none;
  box-shadow: 0 6px 18px #0007;
}

.key:nth-child(-n+3) .key-info { left: 0; transform: none; }
.key:nth-last-child(-n+3) .key-info { left: auto; right: 0; transform: none; }
@media (hover: hover) {
  .key:hover .key-info { display: block; }
}
.key:focus-visible .key-info { display: block; }

.indicator-panel {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 0.8cqw;
  align-self: stretch;
  margin-left: 1.2cqw;
  padding: 0.42cqw 0.7cqw;
  border-radius: 0.66cqw;
  background: linear-gradient(145deg, #17181a, #222326 45%, #17181a);
  box-shadow: inset 0 0.14cqw 0.2cqw #000, inset 0 0 0 0.06cqw #3e3f42, 0 0.08cqw #ffffff12;
}

.indicator-lights {
  display: flex;
  gap: 0.35cqw;
  align-self: flex-start;
  margin-top: 0.3cqw;
}

.indicator-lights i {
  width: 0.24cqw;
  height: 0.24cqw;
  border-radius: 50%;
  background: #62635c;
}

.indicator-lights i:first-child {
  background: var(--accent);
  box-shadow: 0 0 0.3cqw var(--glow);
}

.display {
  flex: 1;
  height: 82%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.21cqw;
  overflow: hidden;
  border-radius: 0.36cqw;
  background: radial-gradient(ellipse at center, #131811, #0b0c0b 76%);
  box-shadow: inset 0 0.07cqw 0.2cqw #000, 0 0 0 0.05cqw #ffffff10;
}

.display i {
  flex: 1;
  max-width: 0.24cqw;
  min-width: 0.1cqw;
  border-radius: 100%;
  background: var(--accent);
  opacity: 0.82;
  box-shadow: 0 0 0.4cqw var(--accent);
  animation: level-dance 0.83s ease-in-out infinite alternate;
  transform-origin: center;
}

@keyframes level-dance {
  from { transform: scaleY(0.45); opacity: 0.48; }
  to { transform: scaleY(1); opacity: 0.9; }
}

@container (max-width: 680px) {
  .recording {
    display: grid;
    grid-template-columns: repeat(10, 1fr);
    grid-auto-rows: clamp(32px, 11cqw, 46px);
    gap: 2px;
    border-radius: 12px;
  }
  .recording .keyboard-row { display: contents; }
  .recording .indicator-panel, .recording .mapping, .recording .key-label svg { display: none; }
  .recording .bubbles { display: none; }
  .recording .extra .key { order: 100; grid-column: span 2; }
  .recording .key {
    width: auto;
    margin: 0;
    order: var(--mobile-order);
    font-size: clamp(9px, 2.5cqw, 13px);
    overflow-wrap: anywhere;
  }
  .recording .letter { font-size: clamp(13px, 3.6cqw, 17px); }
  .recording .symbol { font-size: 10px; }
  .recording .slashes i { width: 3px; height: 10px; }
  .recording .slashes { gap: 2px; }
  .recording .key-icon, .recording .windows-logo { width: 14px; height: 14px; }
  .recording .keycap { border-radius: 5px; }
  .recording .face { inset: 1px 1px 3px; border-radius: 4px; }
  .recording .key.selected .face::before { width: 3px; }
  .recording :is(#key-Space, #key-Insert, #key-Delete) { grid-column: span 2; }
  .recording #key-Backspace .key-label { font-size: 0; }
  .recording #key-Backspace .key-label::before { content: '⌫'; font-size: 14px; }
  .recording :is(#key-PrintScreen, #key-ScrollLock, #key-Pause) { font-size: clamp(8px, 2.35cqw, 12px); }
}

@media (prefers-reduced-motion: reduce) {
  .display i { animation: none; }
  .keycap { transition: none; }
}
</style>
