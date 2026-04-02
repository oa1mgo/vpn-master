<template>
  <div
    class="proc-item"
    :class="{ 'proc-item--dragging': isDragging }"
    draggable="true"
    @dragstart="onDragStart"
    @dragend="onDragEnd"
  >
    <!-- Normal view -->
    <template v-if="!editing">
      <!-- Drag handle -->
      <div class="proc-item__drag-handle" title="拖动排序">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
        </svg>
      </div>

      <!-- Type badge -->
      <span class="proc-item__badge" :style="{ backgroundColor: typeInfo.color + '22', color: typeInfo.color }">
        {{ typeInfo.label }}
      </span>

      <!-- Description -->
      <span class="proc-item__desc" :title="processorDesc">{{ processorDesc }}</span>

      <!-- Spacer -->
      <div class="proc-item__spacer"></div>

      <!-- Toggle switch -->
      <label class="proc-item__toggle" :title="processor.enabled ? '点击禁用' : '点击启用'">
        <input type="checkbox" :checked="processor.enabled" @change="toggleEnabled" />
        <span class="proc-item__toggle-track">
          <span class="proc-item__toggle-thumb"></span>
        </span>
      </label>

      <!-- Edit button -->
      <button class="proc-item__btn proc-item__btn--edit" @click="startEdit" title="编辑规则">
        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
        </svg>
      </button>

      <!-- Delete button -->
      <button class="proc-item__btn proc-item__btn--delete" @click="$emit('delete')" title="删除规则">
        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
        </svg>
      </button>
    </template>

    <!-- Edit mode -->
    <template v-else>
      <div class="proc-item__edit">
        <!-- Type selector -->
        <div class="proc-item__edit-row">
          <span class="proc-item__edit-label">类型</span>
          <select class="proc-item__edit-select" v-model="draft.type">
            <option v-for="t in processorTypes" :key="t.value" :value="t.value">{{ t.label }}</option>
          </select>
        </div>

        <!-- Params inputs by type -->
        <template v-if="draft.type === 'regex'">
          <div class="proc-item__edit-row">
            <span class="proc-item__edit-label">匹配模式</span>
            <input class="proc-item__edit-input" v-model="draft.params.pattern" placeholder="正则表达式，如 .*" />
          </div>
          <div class="proc-item__edit-row">
            <span class="proc-item__edit-label">操作</span>
            <label class="proc-item__radio">
              <input type="radio" :value="true" v-model="draft.params.keep" /> 保留匹配
            </label>
            <label class="proc-item__radio">
              <input type="radio" :value="false" v-model="draft.params.keep" /> 排除匹配
            </label>
          </div>
        </template>

        <template v-else-if="draft.type === 'region'">
          <div class="proc-item__edit-row">
            <span class="proc-item__edit-label">地区</span>
            <input class="proc-item__edit-input" v-model="regionsStr" placeholder="如: 港,美,日 (逗号分隔)" />
          </div>
          <div class="proc-item__edit-row">
            <span class="proc-item__edit-label">操作</span>
            <label class="proc-item__radio">
              <input type="radio" :value="true" v-model="draft.params.keep" /> 保留
            </label>
            <label class="proc-item__radio">
              <input type="radio" :value="false" v-model="draft.params.keep" /> 排除
            </label>
          </div>
        </template>

        <template v-else-if="draft.type === 'sort'">
          <div class="proc-item__edit-row">
            <span class="proc-item__edit-label">排序依据</span>
            <select class="proc-item__edit-select" v-model="draft.params.by">
              <option value="name">名称</option>
              <option value="country">国家</option>
              <option value="type">类型</option>
            </select>
          </div>
          <div class="proc-item__edit-row">
            <span class="proc-item__edit-label">顺序</span>
            <select class="proc-item__edit-select" v-model="draft.params.order">
              <option value="asc">升序</option>
              <option value="desc">降序</option>
            </select>
          </div>
        </template>

        <template v-else-if="draft.type === 'delete'">
          <div class="proc-item__edit-row">
            <span class="proc-item__edit-label">关键词</span>
            <input class="proc-item__edit-input" v-model="draft.params.keyword" placeholder="包含此关键词的节点将被删除" />
          </div>
        </template>

        <template v-else-if="draft.type === 'rename'">
          <div class="proc-item__edit-row">
            <span class="proc-item__edit-label">查找</span>
            <input class="proc-item__edit-input" v-model="draft.params.find" placeholder="原名称/关键词" />
          </div>
          <div class="proc-item__edit-row">
            <span class="proc-item__edit-label">替换为</span>
            <input class="proc-item__edit-input" v-model="draft.params.replace" placeholder="新名称" />
          </div>
        </template>

        <template v-else-if="draft.type === 'script'">
          <div class="proc-item__edit-row proc-item__edit-row--full">
            <span class="proc-item__edit-label">脚本代码</span>
            <textarea class="proc-item__edit-textarea" v-model="draft.params.code" placeholder="// node: 当前节点名称&#10;// 返回 true 保留节点，返回 false 删除&#10;return node.includes('香港');" rows="4"></textarea>
          </div>
        </template>

        <template v-else-if="draft.type === 'property'">
          <div class="proc-item__edit-row">
            <span class="proc-item__edit-label">属性名</span>
            <input class="proc-item__edit-input" v-model="draft.params.key" placeholder="如: udp" />
          </div>
          <div class="proc-item__edit-row">
            <span class="proc-item__edit-label">属性值</span>
            <input class="proc-item__edit-input" v-model="draft.params.value" placeholder="如: true" />
          </div>
        </template>

        <!-- Edit actions -->
        <div class="proc-item__edit-actions">
          <button class="proc-item__btn proc-item__btn--save" @click="saveEdit">保存</button>
          <button class="proc-item__btn proc-item__btn--cancel" @click="cancelEdit">取消</button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  processor: { type: Object, required: true },
  index: { type: Number, required: true }
})

const emit = defineEmits(['delete', 'update'])

const editing = ref(false)
const isDragging = ref(false)
const draft = ref({})
const regionsStr = ref('')

const processorTypes = [
  { value: 'regex', label: '正则过滤' },
  { value: 'region', label: '地区过滤' },
  { value: 'sort', label: '排序' },
  { value: 'delete', label: '删除' },
  { value: 'rename', label: '重命名' },
  { value: 'script', label: '脚本' },
  { value: 'property', label: '属性设置' }
]

const typeColors = {
  regex: '#8b5cf6',
  region: '#10b981',
  sort: '#f59e0b',
  delete: '#ef4444',
  rename: '#6366f1',
  script: '#ec4899',
  property: '#06b6d4'
}

const typeLabels = {
  regex: '正则',
  region: '地区',
  sort: '排序',
  delete: '删除',
  rename: '重命名',
  script: '脚本',
  property: '属性'
}

const typeInfo = computed(() => ({
  color: typeColors[props.processor.type] || '#888',
  label: typeLabels[props.processor.type] || props.processor.type
}))

const processorDesc = computed(() => {
  const p = props.processor
  const { type, params } = p
  if (type === 'regex') {
    const op = params.keep !== false ? '保留匹配' : '排除匹配'
    return `${op} "${params.pattern || '(未设置)'}"`
  }
  if (type === 'region') {
    const op = params.keep !== false ? '保留' : '排除'
    const r = (params.regions || []).join(' / ')
    return `${op} ${r || '(未设置)'}`
  }
  if (type === 'sort') {
    const byMap = { name: '名称', country: '国家', type: '类型' }
    const orderMap = { asc: '升序', desc: '降序' }
    return `按${byMap[params.by] || params.by || '名称'} ${orderMap[params.order] || params.order || '升序'}排序`
  }
  if (type === 'delete') {
    return `删除包含 "${params.keyword || '(未设置)'}" 的节点`
  }
  if (type === 'rename') {
    if (!params.find) return '重命名 (未设置)'
    return `"${params.find}" → "${params.replace}"`
  }
  if (type === 'script') {
    const snippet = (params.code || '').slice(0, 30).replace(/\n/g, ' ')
    return snippet ? `脚本: ${snippet}...` : '脚本 (未设置)'
  }
  if (type === 'property') {
    return `设置属性 ${params.key || '(未设置)'} = ${params.value || '(未设置)'}`
  }
  return JSON.stringify(params || {})
})

function getDefaultParams(type) {
  switch (type) {
    case 'regex': return { pattern: '', keep: true }
    case 'region': return { regions: [], keep: true }
    case 'sort': return { by: 'name', order: 'asc' }
    case 'delete': return { keyword: '' }
    case 'rename': return { find: '', replace: '' }
    case 'script': return { code: '' }
    case 'property': return { key: '', value: '' }
    default: return {}
  }
}

function startEdit() {
  draft.value = {
    type: props.processor.type,
    params: { ...props.processor.params },
    enabled: props.processor.enabled
  }
  regionsStr.value = (props.processor.params?.regions || []).join(', ')
  editing.value = true
}

function cancelEdit() {
  editing.value = false
}

function saveEdit() {
  const params = { ...draft.value.params }
  if (draft.value.type === 'region') {
    params.regions = regionsStr.value.split(',').map(r => r.trim()).filter(Boolean)
  }
  emit('update', { type: draft.value.type, params, enabled: draft.value.enabled !== false })
  editing.value = false
}

function toggleEnabled() {
  emit('update', { ...props.processor, enabled: !props.processor.enabled })
}

function onDragStart(e) {
  isDragging.value = true
  e.dataTransfer.setData('text/plain', String(props.index))
  e.dataTransfer.effectAllowed = 'move'
}

function onDragEnd() {
  isDragging.value = false
}
</script>

<style scoped>
.proc-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background-color: var(--bg-primary);
  transition: opacity 0.15s, box-shadow 0.15s;
  cursor: default;
  margin-bottom: 4px;
}

.proc-item--dragging {
  opacity: 0.5;
}

.proc-item__drag-handle {
  color: var(--text-muted);
  cursor: grab;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  padding: 2px;
}

.proc-item__drag-handle:active {
  cursor: grabbing;
}

.proc-item__badge {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 4px;
  flex-shrink: 0;
  white-space: nowrap;
}

.proc-item__desc {
  font-size: 12px;
  color: var(--text-secondary);
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.proc-item__spacer {
  flex-shrink: 0;
}

/* Toggle */
.proc-item__toggle {
  position: relative;
  flex-shrink: 0;
  cursor: pointer;
}

.proc-item__toggle input {
  display: none;
}

.proc-item__toggle-track {
  display: block;
  width: 32px;
  height: 18px;
  background-color: var(--bg-tertiary);
  border-radius: 9px;
  transition: background-color 0.2s;
  position: relative;
}

.proc-item__toggle-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  background-color: white;
  border-radius: 50%;
  transition: transform 0.2s;
  box-shadow: 0 1px 3px rgba(0,0,0,0.2);
}

.proc-item__toggle input:checked + .proc-item__toggle-track {
  background-color: var(--accent-color);
}

.proc-item__toggle input:checked + .proc-item__toggle-track .proc-item__toggle-thumb {
  transform: translateX(14px);
}

/* Buttons */
.proc-item__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.15s;
  flex-shrink: 0;
  padding: 0;
  background: none;
  color: var(--text-muted);
}

.proc-item__btn--edit:hover {
  background-color: var(--bg-secondary);
  color: var(--accent-color);
}

.proc-item__btn--delete:hover {
  background-color: #fef2f2;
  color: var(--danger-color);
}

[data-theme="dark"] .proc-item__btn--delete:hover {
  background-color: rgba(239, 68, 68, 0.15);
}

/* Edit mode */
.proc-item__edit {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.proc-item__edit-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.proc-item__edit-row--full {
  flex-direction: column;
  align-items: stretch;
}

.proc-item__edit-label {
  font-size: 11px;
  color: var(--text-muted);
  flex-shrink: 0;
  min-width: 48px;
  font-weight: 500;
}

.proc-item__edit-select,
.proc-item__edit-input {
  flex: 1;
  min-width: 0;
  padding: 4px 8px;
  font-size: 12px;
  font-family: inherit;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background-color: var(--bg-secondary);
  color: var(--text-primary);
  outline: none;
  transition: border-color 0.15s;
}

.proc-item__edit-select:focus,
.proc-item__edit-input:focus {
  border-color: var(--accent-color);
}

.proc-item__edit-textarea {
  width: 100%;
  padding: 6px 8px;
  font-size: 12px;
  font-family: 'Fira Code', 'Consolas', monospace;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background-color: var(--bg-secondary);
  color: var(--text-primary);
  outline: none;
  resize: vertical;
  transition: border-color 0.15s;
}

.proc-item__edit-textarea:focus {
  border-color: var(--accent-color);
}

.proc-item__radio {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-secondary);
  cursor: pointer;
}

.proc-item__edit-actions {
  display: flex;
  gap: 6px;
  margin-top: 2px;
}

.proc-item__btn--save {
  width: auto;
  padding: 4px 12px;
  font-size: 12px;
  font-family: inherit;
  font-weight: 500;
  background-color: var(--accent-color);
  color: white;
  border-radius: 4px;
}

.proc-item__btn--save:hover {
  background-color: var(--accent-hover);
}

.proc-item__btn--cancel {
  width: auto;
  padding: 4px 12px;
  font-size: 12px;
  font-family: inherit;
  background-color: var(--bg-secondary);
  color: var(--text-secondary);
  border: 1px solid var(--border-color);
  border-radius: 4px;
}

.proc-item__btn--cancel:hover {
  background-color: var(--bg-tertiary);
}
</style>
