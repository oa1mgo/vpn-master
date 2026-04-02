<template>
  <div class="sub-item" :class="{ 'sub-item--dragging': isDragging }" draggable="true"
    @dragstart="onDragStart" @dragend="onDragEnd">
    <!-- Drag Handle -->
    <div class="sub-item__drag" title="拖动排序">
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
        <line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
      </svg>
    </div>

    <div class="sub-item__body">
      <!-- Header row: name + type badge + enabled + actions -->
      <div class="sub-item__header">
        <!-- Edit mode: name input -->
        <input v-if="editing" v-model="draft.name" class="sub-item__name-input" placeholder="订阅名称" @keydown.enter="saveEdit" @keydown.escape="cancelEdit" />
        <!-- View mode: name -->
        <span v-else class="sub-item__name" @dblclick="startEdit">{{ localSub.name }}</span>

        <div class="sub-item__badges">
          <span class="sub-item__type-badge" :class="`sub-item__type-badge--${localSub.type}`">
            {{ localSub.type === 'url' ? 'URL' : '剪贴板' }}
          </span>
          <span v-if="editing" class="sub-item__modified-badge">修改中</span>
        </div>

        <div class="sub-item__actions">
          <!-- Toggle enabled -->
          <label class="sub-item__toggle" :title="localSub.enabled ? '禁用' : '启用'">
            <input type="checkbox" :checked="localSub.enabled" @change="toggleEnabled" />
            <span class="sub-item__toggle-slider"></span>
          </label>
          <!-- Edit / Save -->
          <button v-if="!editing" class="sub-item__btn sub-item__btn--edit" @click="startEdit" title="编辑">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button v-else class="sub-item__btn sub-item__btn--save" @click="saveEdit" title="保存">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </button>
          <!-- Delete -->
          <button class="sub-item__btn sub-item__btn--delete" @click="confirmDelete" :class="{ 'sub-item__btn--confirm': deleteConfirm }" title="删除">
            <svg v-if="!deleteConfirm" xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
            </svg>
            <span v-else class="sub-item__confirm-text">确认</span>
          </button>
        </div>
      </div>

      <!-- Edit fields (always visible when editing) -->
      <div v-if="editing" class="sub-item__fields">
        <!-- Type selector -->
        <div class="sub-item__field-row">
          <label class="sub-item__label">类型</label>
          <div class="sub-item__type-selector">
            <button class="sub-item__type-btn" :class="{ active: draft.type === 'url' }" @click="draft.type = 'url'">URL</button>
            <button class="sub-item__type-btn" :class="{ active: draft.type === 'clipboard' }" @click="draft.type = 'clipboard'">剪贴板</button>
          </div>
        </div>

        <!-- URL input -->
        <div v-if="draft.type === 'url'" class="sub-item__field-row">
          <label class="sub-item__label">订阅地址</label>
          <input v-model="draft.url" class="sub-item__input" placeholder="https://example.com/proxies.txt" />
        </div>

        <!-- Clipboard content textarea -->
        <div v-if="draft.type === 'clipboard'" class="sub-item__field-row sub-item__field-row--grow">
          <label class="sub-item__label">代理配置 (多行)</label>
          <textarea v-model="draft.localContent" class="sub-item__textarea" placeholder="vmess://...&#10;ss://...&#10;trojan://..."></textarea>
        </div>

        <!-- Merge source -->
        <div class="sub-item__field-row">
          <label class="sub-item__label">合并策略</label>
          <select v-model="draft.mergeSource" class="sub-item__select">
            <option value="remoteFirst">远程优先</option>
            <option value="localFirst">本地优先</option>
            <option value="onlyRemote">仅远程</option>
            <option value="onlyLocal">仅本地</option>
          </select>
        </div>
      </div>

      <!-- Processor rules summary (view mode) -->
      <div v-if="!editing && localSub.processors && localSub.processors.length > 0" class="sub-item__processors">
        <span class="sub-item__processors-label">处理规则:</span>
        <span v-for="(p, i) in localSub.processors" :key="i" class="sub-item__processor-chip">{{ p.type || p }}</span>
      </div>

      <!-- Add processor row (edit mode) -->
      <div v-if="editing" class="sub-item__field-row sub-item__field-row--inline">
        <label class="sub-item__label">处理规则</label>
        <div class="sub-item__processors-editor">
          <div class="sub-item__processor-tags">
            <span v-for="(p, i) in draft.processors" :key="i" class="sub-item__processor-chip">
              {{ p.type || p }}
              <button class="sub-item__processor-remove" @click="removeProcessor(i)">
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </span>
          </div>
          <div class="sub-item__processor-add">
            <select v-model="newProcessorType" class="sub-item__select sub-item__select--small">
              <option value="">选择规则类型...</option>
              <option value="filter">过滤</option>
              <option value="sort">排序</option>
              <option value="dedup">去重</option>
              <option value="name-filter">名称过滤</option>
            </select>
            <input v-model="newProcessorValue" class="sub-item__input sub-item__input--small" placeholder="参数值" />
            <button class="sub-item__btn sub-item__btn--add-processor" @click="addProcessor" :disabled="!newProcessorType">+</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'

const props = defineProps({
  subscription: { type: Object, required: true },
  index: { type: Number, required: true }
})

const emit = defineEmits(['delete', 'update', 'reorder'])

// Local reactive copy of the subscription
const localSub = reactive({ ...props.subscription })

// Watch for external prop changes (e.g., reorder from store)
watch(() => props.subscription, (newVal) => {
  Object.assign(localSub, newVal)
}, { deep: true })

// Edit state
const editing = ref(false)
const draft = reactive({
  name: '',
  type: 'url',
  url: '',
  localContent: '',
  mergeSource: 'remoteFirst',
  processors: []
})

// Delete confirm state
const deleteConfirm = ref(false)
let deleteTimer = null

// Drag state
const isDragging = ref(false)

// Processor editing
const newProcessorType = ref('')
const newProcessorValue = ref('')

function startEdit() {
  draft.name = localSub.name || ''
  draft.type = localSub.type || 'url'
  draft.url = localSub.url || ''
  draft.localContent = localSub.localContent || ''
  draft.mergeSource = localSub.mergeSource || 'remoteFirst'
  draft.processors = localSub.processors ? [...localSub.processors] : []
  editing.value = true
}

function cancelEdit() {
  editing.value = false
}

function saveEdit() {
  // Apply all draft changes to localSub (reactive, so store sees it)
  localSub.name = draft.name
  localSub.type = draft.type
  localSub.url = draft.type === 'url' ? draft.url : ''
  localSub.localContent = draft.type === 'clipboard' ? draft.localContent : ''
  localSub.mergeSource = draft.mergeSource
  localSub.processors = [...draft.processors]
  editing.value = false
  emit('update', { ...localSub })
}

function toggleEnabled() {
  localSub.enabled = !localSub.enabled
  emit('update', { ...localSub })
}

function confirmDelete() {
  if (!deleteConfirm.value) {
    deleteConfirm.value = true
    deleteTimer = setTimeout(() => {
      deleteConfirm.value = false
    }, 3000)
  } else {
    clearTimeout(deleteTimer)
    emit('delete', props.index)
  }
}

function onDragStart(e) {
  isDragging.value = true
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.setData('text/plain', props.index.toString())
}

function onDragEnd() {
  isDragging.value = false
}

function addProcessor() {
  if (!newProcessorType.value) return
  const rule = newProcessorValue.value ? { type: newProcessorType.value, value: newProcessorValue.value } : { type: newProcessorType.value }
  draft.processors.push(rule)
  newProcessorType.value = ''
  newProcessorValue.value = ''
}

function removeProcessor(i) {
  draft.processors.splice(i, 1)
}
</script>

<style scoped>
.sub-item {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 10px 10px 10px 0;
  border-bottom: 1px solid var(--border-color);
  transition: background-color 0.15s ease, opacity 0.15s ease;
  border-radius: 4px;
  cursor: default;
}

.sub-item:last-child {
  border-bottom: none;
}

.sub-item--dragging {
  opacity: 0.5;
  background-color: var(--bg-tertiary);
}

/* Drag handle */
.sub-item__drag {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px 6px;
  cursor: grab;
  color: var(--text-muted);
  flex-shrink: 0;
  border-radius: 4px;
  transition: color 0.15s, background-color 0.15s;
}

.sub-item__drag:hover {
  color: var(--text-secondary);
  background-color: var(--bg-tertiary);
}

.sub-item__drag:active {
  cursor: grabbing;
}

/* Body */
.sub-item__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* Header row */
.sub-item__header {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.sub-item__name {
  flex: 1;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: text;
  min-width: 0;
}

.sub-item__name-input {
  flex: 1;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  background: var(--bg-primary);
  border: 1px solid var(--accent-color);
  border-radius: 4px;
  padding: 2px 6px;
  outline: none;
  min-width: 0;
  font-family: inherit;
}

.sub-item__badges {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.sub-item__type-badge {
  font-size: 10px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 10px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.sub-item__type-badge--url {
  background-color: var(--accent-color);
  color: white;
}

.sub-item__type-badge--clipboard {
  background-color: var(--bg-tertiary);
  color: var(--text-secondary);
  border: 1px solid var(--border-color);
}

.sub-item__modified-badge {
  font-size: 10px;
  padding: 2px 5px;
  border-radius: 8px;
  background-color: var(--success-color);
  color: white;
  font-weight: 600;
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.sub-item__actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

/* Toggle switch */
.sub-item__toggle {
  position: relative;
  display: inline-block;
  width: 32px;
  height: 18px;
  cursor: pointer;
}

.sub-item__toggle input {
  opacity: 0;
  width: 0;
  height: 0;
  position: absolute;
}

.sub-item__toggle-slider {
  position: absolute;
  inset: 0;
  background-color: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  border-radius: 18px;
  transition: background-color 0.2s;
}

.sub-item__toggle-slider::before {
  content: '';
  position: absolute;
  width: 12px;
  height: 12px;
  left: 2px;
  top: 50%;
  transform: translateY(-50%);
  background-color: var(--text-muted);
  border-radius: 50%;
  transition: transform 0.2s, background-color 0.2s;
}

.sub-item__toggle input:checked + .sub-item__toggle-slider {
  background-color: var(--success-color);
  border-color: var(--success-color);
}

.sub-item__toggle input:checked + .sub-item__toggle-slider::before {
  transform: translate(14px, -50%);
  background-color: white;
}

/* Buttons */
.sub-item__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s;
  font-size: 11px;
  font-weight: 600;
  font-family: inherit;
  background: transparent;
  color: var(--text-muted);
  padding: 0;
}

.sub-item__btn--edit:hover {
  background-color: var(--bg-tertiary);
  color: var(--accent-color);
}

.sub-item__btn--save {
  color: var(--success-color);
}

.sub-item__btn--save:hover {
  background-color: var(--success-color);
  color: white;
}

.sub-item__btn--delete:hover {
  background-color: var(--danger-color);
  color: white;
}

.sub-item__btn--confirm {
  background-color: var(--danger-color);
  color: white;
  width: auto;
  padding: 0 6px;
}

.sub-item__confirm-text {
  font-size: 11px;
  font-weight: 600;
  font-family: inherit;
}

.sub-item__btn--add-processor {
  width: 28px;
  height: 28px;
  font-size: 16px;
  background-color: var(--accent-color);
  color: white;
  border-radius: 4px;
  flex-shrink: 0;
}

.sub-item__btn--add-processor:hover:not(:disabled) {
  background-color: var(--accent-hover);
}

.sub-item__btn--add-processor:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Fields */
.sub-item__fields {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background-color: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  padding: 10px;
}

.sub-item__field-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.sub-item__field-row--grow {
  align-items: stretch;
}

.sub-item__field-row--inline {
  flex-direction: column;
  gap: 6px;
}

.sub-item__label {
  font-size: 11px;
  color: var(--text-muted);
  min-width: 56px;
  padding-top: 5px;
  flex-shrink: 0;
  font-weight: 500;
}

.sub-item__input {
  flex: 1;
  font-size: 12px;
  color: var(--text-primary);
  background-color: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  padding: 4px 8px;
  outline: none;
  font-family: inherit;
  transition: border-color 0.15s;
  min-width: 0;
}

.sub-item__input:focus {
  border-color: var(--accent-color);
}

.sub-item__input--small {
  font-size: 11px;
  padding: 3px 6px;
}

.sub-item__textarea {
  flex: 1;
  font-size: 11px;
  color: var(--text-primary);
  background-color: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  padding: 6px 8px;
  outline: none;
  font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
  resize: vertical;
  min-height: 60px;
  line-height: 1.5;
  transition: border-color 0.15s;
}

.sub-item__textarea:focus {
  border-color: var(--accent-color);
}

.sub-item__select {
  flex: 1;
  font-size: 12px;
  color: var(--text-primary);
  background-color: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  padding: 4px 8px;
  outline: none;
  font-family: inherit;
  cursor: pointer;
  transition: border-color 0.15s;
  min-width: 0;
}

.sub-item__select:focus {
  border-color: var(--accent-color);
}

.sub-item__select--small {
  font-size: 11px;
  padding: 3px 6px;
}

/* Type selector */
.sub-item__type-selector {
  display: flex;
  gap: 4px;
}

.sub-item__type-btn {
  font-size: 11px;
  font-weight: 500;
  padding: 3px 10px;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background-color: var(--bg-secondary);
  color: var(--text-muted);
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
}

.sub-item__type-btn.active {
  background-color: var(--accent-color);
  border-color: var(--accent-color);
  color: white;
}

.sub-item__type-btn:hover:not(.active) {
  border-color: var(--accent-color);
  color: var(--accent-color);
}

/* Processors */
.sub-item__processors {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  padding: 2px 0;
}

.sub-item__processors-label {
  font-size: 10px;
  color: var(--text-muted);
}

.sub-item__processor-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 8px;
  background-color: var(--bg-tertiary);
  color: var(--text-secondary);
  border: 1px solid var(--border-color);
  font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
}

.sub-item__processors-editor {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.sub-item__processor-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.sub-item__processor-remove {
  display: inline-flex;
  align-items: center;
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-muted);
  padding: 0;
  line-height: 1;
  transition: color 0.15s;
}

.sub-item__processor-remove:hover {
  color: var(--danger-color);
}

.sub-item__processor-add {
  display: flex;
  gap: 4px;
  align-items: center;
}
</style>
