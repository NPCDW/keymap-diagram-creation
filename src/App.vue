<template>
  <div class="app-shell" :style="themeStyle">
    <header class="topbar">
      <div class="container nav">
        <h1>
          <span class="brand-icon"><Keyboard /></span>
          <span class="wordmark">Keymap<span>Studio</span></span>
          <span class="subtitle">快捷键示意图制作工具</span>
        </h1>
        <div class="nav-actions">
          <button class="help-button" aria-label="使用说明" @click="help.showModal()">
            <CircleHelp /><span>使用说明</span>
          </button>
          <button class="btn" aria-label="导出图片" :disabled="exporting" @click="exportImage">
            <Download /><span>{{ exporting ? '正在导出' : '导出图片' }}</span>
          </button>
          <button id="add-shortcut-btn" class="btn primary" :disabled="recording" @click="startRecording()">
            <Plus />添加快捷键
          </button>
        </div>
      </div>
    </header>

    <main>
      <section class="stage" :class="{ expanded }" aria-label="键盘预览">
        <div class="container">
          <div class="toolbar preview-toolbar">
            <h2><Keyboard />键盘预览<span class="layout-tag">87 键 · TKL</span></h2>
            <div class="view-switch" role="group" aria-label="预览与导出样式">
              <button :aria-pressed="!keyboardOnly" @click="keyboardOnly = false">键盘 + 列表</button>
              <button :aria-pressed="keyboardOnly" @click="keyboardOnly = true">键帽直显</button>
            </div>
            <div class="controls">
              <div class="colors" role="group" aria-label="键盘配色">
                <button v-for="item in themes" :key="item.color" :style="{ '--swatch': item.color }"
                  :aria-label="item.name" :title="item.name" :aria-pressed="theme === item.color"
                  @click="theme = item.color"></button>
              </div>
              <button class="icon-btn" :aria-label="sound ? '关闭按键音' : '开启按键音'"
                :aria-pressed="sound" :title="sound ? '关闭按键音' : '开启按键音'" @click="toggleSound">
                <Volume2 v-if="sound" /><VolumeX v-else />
              </button>
              <button class="icon-btn" :aria-label="expanded ? '退出全屏' : '全屏预览'"
                :title="expanded ? '退出全屏' : '全屏预览'" @click="expanded = !expanded">
                <Minimize v-if="expanded" /><Maximize v-else />
              </button>
            </div>
          </div>

          <section v-if="recording" ref="recorder" class="recorder" aria-label="添加快捷键">
            <div class="record-content">
              <strong><i></i>{{ naming ? '添加描述' : '正在录制' }}</strong>
              <div class="chord" aria-live="polite">
                <span v-if="!selected.length" class="muted">等待按键…</span>
                <template v-for="(code, index) in selected" :key="code">
                  <Plus v-if="index" /><kbd>{{ keyLabel(code) }}</kbd>
                </template>
              </div>
              <input v-if="naming" ref="descriptionInput" v-model="description" aria-label="快捷键描述"
                placeholder="请输入快捷键描述" @keydown.enter="confirmAdd" @keydown.esc="backToKeys" />
              <span v-else class="record-tip">可依次按下组合键，或点击键帽选取</span>
            </div>
            <div class="record-actions">
              <button class="btn" @click="cancelRecording">取消</button>
              <button v-if="naming" class="btn" @click="backToKeys">上一步</button>
              <button v-if="naming" class="btn primary" :disabled="!description.trim()" @click="confirmAdd">确认添加</button>
              <button v-else class="btn primary" :disabled="!hasMainKey" @click="finishRecording">下一步<ArrowRight /></button>
            </div>
          </section>

          <div class="stage-board">
            <KeyboardPreview :shortcuts="shortcuts" :detailed="keyboardOnly" :recording="recording && !naming"
              :selected="selected" :down="downKeys" @select="clickKey" />
          </div>
          <p class="hint"><MousePointerClick />{{ hint }}</p>
        </div>
      </section>

      <section class="container list-panel" aria-label="快捷键列表">
        <div class="toolbar list-toolbar">
          <h2><List />快捷键列表<span class="count">{{ shortcuts.length }}</span></h2>
          <div class="list-actions">
            <label class="search"><Search /><input v-model="search" placeholder="搜索快捷键或描述" aria-label="搜索快捷键或描述" />
              <button v-if="search" aria-label="清除搜索" @click="search = ''"><X /></button>
            </label>
            <button class="reset" :disabled="!shortcuts.length" @click="resetDialog.showModal()"><RotateCcw />重置</button>
          </div>
        </div>
        <div v-if="!visibleRows.length" class="empty">
          <template v-if="!shortcuts.length">
            <div class="key-art" aria-hidden="true"><span><Command /></span><span><Plus /></span><span><ArrowBigUp /></span></div>
            <strong>暂无快捷键</strong>
            <p>添加后可在这里编辑描述和调整顺序</p>
          </template>
          <template v-else>
            <Search /><strong>没有匹配的快捷键</strong>
            <button class="clear-search" @click="search = ''">清除搜索</button>
          </template>
        </div>
        <table v-else class="shortcut-table">
          <thead><tr>
            <th class="index">序号</th>
            <th class="binding"><button @click="toggleSort('keys')">快捷键<component :is="sortIcon('keys')" /></button></th>
            <th><button @click="toggleSort('description')">描述<component :is="sortIcon('description')" /></button></th>
            <th class="actions">操作</th>
          </tr></thead>
          <tbody>
            <tr v-for="(row, index) in visibleRows" :key="row.id" :draggable="canDrag && editId !== row.id"
              :class="{ dragging: draggingId === row.id }" @dragstart="startDrag($event, row)"
              @dragover.prevent @drop.prevent="moveTo(row)" @dragend="draggingId = null">
              <td class="index"><GripVertical v-if="canDrag" />{{ index + 1 }}</td>
              <td><div class="chord"><template v-for="(code, i) in row.keys" :key="code">
                <Plus v-if="i" /><kbd>{{ keyLabel(code) }}</kbd>
              </template></div></td>
              <td>
                <input v-if="editId === row.id" v-focus v-model="editText" aria-label="编辑快捷键描述"
                  @keydown.enter="saveEdit(row, $event)" @keydown.esc="editId = null" />
                <span v-else>{{ row.description }}</span>
              </td>
              <td class="actions">
                <template v-if="editId === row.id">
                  <button class="icon-btn" aria-label="保存" title="保存" @click="saveEdit(row)"><Check /></button>
                  <button class="icon-btn" aria-label="取消" title="取消" @click="editId = null"><X /></button>
                </template>
                <template v-else>
                  <button class="icon-btn" aria-label="编辑" title="编辑" @click="startEdit(row)"><Pencil /></button>
                  <button class="icon-btn delete" aria-label="删除" title="删除" @click="removeRow(row)"><Trash2 /></button>
                </template>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </main>

    <dialog ref="help" aria-label="使用说明" @click.self="help.close()">
      <article>
        <h2><CircleHelp />使用说明<button class="icon-btn" aria-label="关闭" @click="help.close()"><X /></button></h2>
        <h3>录制快捷键</h3>
        <p>点击键帽或「添加快捷键」开始。组合键可以分开录入，例如按下 Ctrl 再松开，接着按 C。再次点击键帽可取消选中。</p>
        <h3>查看和整理</h3>
        <p>键帽显示简短描述，悬停可查看完整组合。列表支持搜索、排序和编辑。清空搜索并取消排序后可拖动行调整顺序。</p>
        <h3>保存和导出</h3>
        <p>快捷键自动保存在当前浏览器。导出的 PNG 使用当前样式和配色。「键盘 + 列表」附带完整列表。「键帽直显」只导出键盘，单键操作标在键帽上，组合键显示在气泡里。</p>
      </article>
    </dialog>
    <dialog ref="resetDialog" aria-label="重置快捷键">
      <article>
        <h2>重置所有快捷键？</h2>
        <p>将永久删除当前浏览器中保存的 {{ shortcuts.length }} 条快捷键。</p>
        <div class="record-actions">
          <button class="btn" autofocus @click="resetDialog.close()">取消</button>
          <button class="btn danger" @click="resetAllData">确认重置</button>
        </div>
      </article>
    </dialog>
    <Transition name="fade"><div v-if="message" class="toast" role="status">{{ message }}</div></Transition>

    <div v-if="exporting" class="export-wrap" aria-hidden="true" inert>
      <div ref="poster" class="poster">
        <KeyboardPreview :shortcuts="exportRows" :detailed="exportKeyboardOnly" print />
        <section v-if="!exportKeyboardOnly && exportRows.length" class="poster-list">
          <div v-for="row in exportRows" :key="row.id">
            <div class="chord"><template v-for="(code, i) in row.keys" :key="code">
              <Plus v-if="i" /><kbd>{{ keyLabel(code) }}</kbd>
            </template></div>
            <span>{{ row.description }}</span>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  ArrowBigUp, ArrowDown, ArrowDownUp, ArrowRight, ArrowUp, Check, CircleHelp, Command,
  Download, GripVertical, Keyboard, List, Maximize, Minimize, MousePointerClick, Pencil,
  Plus, RotateCcw, Search, Trash2, Volume2, VolumeX, X
} from '@lucide/vue'
import { toBlob } from 'html-to-image'
import KeyboardPreview from './KeyboardPreview.vue'
import { isModifier, keyLabel, normalizeKeys } from './keyboard'

const STORAGE_KEY = 'keyboard-shortcuts-data'
const themes = [
  { name: '荧光绿', color: '#b0fa52', hue: 0 },
  { name: '冰川蓝', color: '#67caff', hue: 112 },
  { name: '电光紫', color: '#b099ff', hue: 180 },
  { name: '珊瑚橙', color: '#ff9263', hue: 296 }
]
const theme = ref(themes[0].color)
const themeStyle = computed(() => ({
  '--accent': theme.value,
  '--hue': `${themes.find(item => item.color === theme.value).hue}deg`
}))
const message = ref('')
let messageTimer
function notify(text) {
  clearTimeout(messageTimer)
  message.value = text
  messageTimer = setTimeout(() => { message.value = '' }, 2400)
}

function loadShortcuts() {
  try {
    const rows = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    if (Array.isArray(rows)) return rows
  } catch {
    notify('无法读取本地快捷键')
  }
  return []
}
const shortcuts = ref(loadShortcuts())
watch(shortcuts, rows => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rows))
  } catch {
    notify('浏览器无法保存更改，请导出图片备份')
  }
}, { deep: true })

const help = ref(null)
const resetDialog = ref(null)
const keyboardOnly = ref(false)
const expanded = ref(false)
const recording = ref(false)
const recorder = ref(null)
const naming = ref(false)
const selected = ref([])
const description = ref('')
const descriptionInput = ref(null)
const downKeys = ref([])
const hasMainKey = computed(() => selected.value.some(code => !isModifier(code)))
const hint = computed(() => {
  if (naming.value) return '填写描述，按回车键保存'
  if (recording.value) return hasMainKey.value ? '再次点击可取消选中，按回车键继续' : '请选择一个主键，可搭配修饰键'
  return '点击键帽或「添加快捷键」开始录制'
})

function startRecording() {
  editId.value = null
  recording.value = true
  nextTick(() => recorder.value?.scrollIntoView({ block: 'nearest' }))
}
function cancelRecording() {
  recording.value = false
  naming.value = false
  selected.value = []
  description.value = ''
}
function backToKeys() {
  naming.value = false
}
function chooseKey(code) {
  if (!isModifier(code) && hasMainKey.value) {
    notify('只能选择一个主键，请先点击已选的主键取消选择')
    return
  }
  selected.value = normalizeKeys([code, ...selected.value])
}
function clickKey(code) {
  playSound()
  if (!recording.value) startRecording()
  backToKeys()
  if (selected.value.includes(code)) {
    selected.value = selected.value.filter(key => key !== code)
  } else {
    chooseKey(code)
  }
}
function finishRecording() {
  naming.value = true
  nextTick(() => descriptionInput.value?.focus())
}
function confirmAdd(event) {
  if (event.isComposing || !description.value.trim()) return
  const keys = selected.value
  if (shortcuts.value.some(row => row.keys.join('+') === keys.join('+'))) {
    notify('该快捷键已存在，请更换组合')
    backToKeys()
    return
  }
  shortcuts.value.push({
    id: Date.now(), keys, displayKeys: keys.map(keyLabel), modifiers: keys.filter(isModifier).map(keyLabel),
    description: description.value.trim(), editing: false
  })
  search.value = ''
  cancelRecording()
  notify('已添加快捷键')
}

function handleKeyDown(event) {
  if (event.target instanceof HTMLInputElement || help.value.open || resetDialog.value.open) return
  if (recording.value && !naming.value) {
    event.preventDefault()
    if (!event.code || event.repeat) return
    if (event.code === 'Enter' && hasMainKey.value) return finishRecording()
    if (event.code === 'Escape' && hasMainKey.value) return cancelRecording()
    if (!selected.value.includes(event.code)) chooseKey(event.code)
  } else if (event.code === 'Escape') {
    expanded.value = false
  }
  if (!event.repeat && event.code) {
    downKeys.value.push(event.code)
    playSound()
  }
}
function releaseKey(event) {
  downKeys.value = downKeys.value.filter(key => key !== event.code)
}
function releaseAll() {
  downKeys.value = []
}

const sound = ref(false)
let audio
function toggleSound() {
  sound.value = !sound.value
  if (sound.value) {
    audio ??= new AudioContext()
    audio.resume()
    playSound()
  }
}
function playSound() {
  if (!sound.value || !audio) return
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  const time = audio.currentTime
  tone.type = 'triangle'
  tone.frequency.setValueAtTime(850, time)
  tone.frequency.exponentialRampToValueAtTime(160, time + 0.04)
  volume.gain.setValueAtTime(0.09, time)
  volume.gain.exponentialRampToValueAtTime(0.001, time + 0.05)
  tone.connect(volume).connect(audio.destination)
  tone.start()
  tone.stop(time + 0.05)
}

const search = ref('')
const sortBy = ref('')
const descending = ref(false)
const keyNames = row => row.keys.map(keyLabel).join('+')
const sortedRows = computed(() => {
  if (!sortBy.value) return shortcuts.value
  const text = sortBy.value === 'keys' ? keyNames : row => row.description
  return [...shortcuts.value].sort((a, b) => text(a).localeCompare(text(b), 'zh-CN', { numeric: true }) * (descending.value ? -1 : 1))
})
const visibleRows = computed(() => {
  const term = search.value.trim().toLowerCase()
  return sortedRows.value.filter(row => row.description.toLowerCase().includes(term) ||
    keyNames(row).toLowerCase().includes(term.replaceAll(' ', '')))
})
function toggleSort(field) {
  if (sortBy.value !== field) {
    sortBy.value = field
    descending.value = false
  } else if (!descending.value) {
    descending.value = true
  } else {
    sortBy.value = ''
  }
}
function sortIcon(field) {
  if (sortBy.value !== field) return ArrowDownUp
  return descending.value ? ArrowDown : ArrowUp
}
const canDrag = computed(() => !sortBy.value && !search.value)
const draggingId = ref(null)
function startDrag(event, row) {
  draggingId.value = row.id
  event.dataTransfer.setData('text/plain', String(row.id))
}
function moveTo(target) {
  const rows = shortcuts.value
  const from = rows.findIndex(row => row.id === draggingId.value)
  if (from === -1 || !canDrag.value) return
  const to = rows.indexOf(target)
  const [row] = rows.splice(from, 1)
  rows.splice(to, 0, row)
  draggingId.value = null
}
const editId = ref(null)
const editText = ref('')
const vFocus = { mounted: el => el.focus() }
function startEdit(row) {
  editText.value = row.description
  editId.value = row.id
}
function saveEdit(row, event) {
  if (event?.isComposing) return
  if (!editText.value.trim()) return notify('描述不能为空')
  row.description = editText.value.trim()
  editId.value = null
}
function removeRow(row) {
  shortcuts.value = shortcuts.value.filter(item => item.id !== row.id)
  notify('已删除快捷键')
}
function resetAllData() {
  resetDialog.value.close()
  cancelRecording()
  shortcuts.value = []
  search.value = ''
  sortBy.value = ''
  editId.value = null
  notify('已重置所有快捷键')
}

// Render a fixed-width copy so phone and desktop exports include the entire layout.
const exporting = ref(false)
const exportRows = ref([])
const exportKeyboardOnly = ref(false)
const poster = ref(null)
async function exportImage() {
  exporting.value = true
  exportKeyboardOnly.value = keyboardOnly.value
  const rows = keyboardOnly.value ? shortcuts.value : sortedRows.value
  exportRows.value = rows.map(row => ({ ...row }))
  try {
    await nextTick()
    await document.fonts.ready
    const blob = await toBlob(poster.value, { pixelRatio: 3 })
    const link = document.createElement('a')
    link.download = `keyboard-shortcuts-${Date.now()}.png`
    link.href = URL.createObjectURL(blob)
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  } catch (error) {
    console.error('导出失败', error)
    notify('图片导出失败，请重试')
  } finally {
    exporting.value = false
    exportRows.value = []
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('keyup', releaseKey)
  window.addEventListener('blur', releaseAll)
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('keyup', releaseKey)
  window.removeEventListener('blur', releaseAll)
  clearTimeout(messageTimer)
  audio?.close()
})
</script>
