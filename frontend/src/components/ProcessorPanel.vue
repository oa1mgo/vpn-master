<template>
  <div class="processor-panel">
    <div class="panel-heading">处理器规则</div>

    <div class="proc-list-container">
      <div
        class="proc-list"
        @dragover.prevent="onDragOver"
        @drop="onDrop"
        @dragleave="onDragLeave"
      >
        <!-- Empty state -->
        <div v-if="store.processors.length === 0" class="proc-list__empty">
          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color: var(--text-muted); margin-bottom: 6px;">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
          </svg>
          <p>暂无处理规则</p>
          <p>点击下方添加</p>
        </div>

        <!-- Drop indicator -->
        <div
          v-if="dragOverIndex !== null && dragOverIndex !== dragSourceIndex"
          class="proc-list__drop-indicator"
          :style="{ top: dropIndicatorTop + 'px' }"
        >
          <div class="proc-list__drop-line"></div>
        </div>

        <!-- Processor items -->
        <ProcessorItem
          v-for="(processor, i) in store.processors"
          :key="processor.id || i"
          :processor="processor"
          :index="i"
          class="proc-item-wrapper"
          :class="{ 'proc-item-wrapper--hidden': dragOverIndex === i }"
          @delete="store.removeProcessor(i)"
          @update="(updated) => store.updateProcessor(i, updated)"
        />
      </div>
    </div>

    <!-- Add processor -->
    <div class="proc-add">
      <!-- Type selector dropdown -->
      <div v-if="showTypeSelector" class="proc-add__dropdown">
        <div class="proc-add__dropdown-title">选择规则类型</div>
        <button
          v-for="t in processorTypes"
          :key="t.value"
          class="proc-add__dropdown-item"
          @click="addProcessor(t.value)"
        >
          <span class="proc-add__item-dot" :style="{ backgroundColor: t.color }"></span>
          <div>
            <div class="proc-add__dropdown-item-title">{{ t.label }}</div>
            <div class="proc-add__dropdown-item-desc">{{ t.desc }}</div>
          </div>
        </button>
        <button class="proc-add__dropdown-cancel" @click="showTypeSelector = false">取消</button>
      </div>

      <!-- Add button -->
      <button v-if="!showTypeSelector" class="proc-add__btn" @click="showTypeSelector = true">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        添加规则
      </button>
    </div>

    <!-- Footer -->
    <div class="proc-footer" v-if="store.processors.length > 0">
      <span>{{ store.processors.length }} 条规则</span>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useSubscriptionStore } from '../stores/subscriptions.js'
import ProcessorItem from './ProcessorItem.vue'

const store = useSubscriptionStore()
const showTypeSelector = ref(false)
const dragSourceIndex = ref(null)
const dragOverIndex = ref(null)
const dropIndicatorTop = ref(0)

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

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

function addProcessor(type) {
  store.addProcessor({
    id: genId(),
    type,
    params: getDefaultParams(type),
    enabled: true
  })
  showTypeSelector.value = false
}

const processorTypes = [
  { value: 'regex', label: '正则过滤', desc: '用正则表达式过滤节点', color: '#8b5cf6' },
  { value: 'region', label: '地区过滤', desc: '按国家/地区过滤节点', color: '#10b981' },
  { value: 'sort', label: '排序', desc: '按名称/国家/类型排序', color: '#f59e0b' },
  { value: 'delete', label: '删除', desc: '按关键词删除节点', color: '#ef4444' },
  { value: 'rename', label: '重命名', desc: '替换节点名称', color: '#6366f1' },
  { value: 'script', label: '脚本', desc: '执行 JavaScript 脚本', color: '#ec4899' },
  { value: 'property', label: '属性设置', desc: '设置节点属性', color: '#06b6d4' }
]

// Drag-to-reorder
function onDragOver(e) {
  e.preventDefault()
  e.dataTransfer.dropEffect = 'move'

  const listEl = e.currentTarget
  const wrappers = [...listEl.querySelectorAll('.proc-item-wrapper')]
  if (wrappers.length === 0) return

  const mouseY = e.clientY
  let closestIndex = wrappers.length

  for (let i = 0; i < wrappers.length; i++) {
    const rect = wrappers[i].getBoundingClientRect()
    const midY = rect.top + rect.height / 2
    if (mouseY < midY) {
      closestIndex = i
      break
    }
  }

  dragOverIndex.value = closestIndex

  if (closestIndex < wrappers.length) {
    const rect = wrappers[closestIndex].getBoundingClientRect()
    const containerRect = listEl.getBoundingClientRect()
    dropIndicatorTop.value = rect.top - containerRect.top
  } else {
    const last = wrappers[wrappers.length - 1]
    const rect = last.getBoundingClientRect()
    const containerRect = listEl.getBoundingClientRect()
    dropIndicatorTop.value = rect.bottom - containerRect.top
  }
}

function onDragLeave(e) {
  if (!e.currentTarget.contains(e.relatedTarget)) {
    dragOverIndex.value = null
  }
}

function onDrop(e) {
  e.preventDefault()
  const fromIndex = parseInt(e.dataTransfer.getData('text/plain'), 10)
  if (isNaN(fromIndex)) {
    dragOverIndex.value = null
    return
  }

  const listEl = e.currentTarget
  const wrappers = [...listEl.querySelectorAll('.proc-item-wrapper')]
  if (wrappers.length === 0) {
    dragOverIndex.value = null
    return
  }

  const mouseY = e.clientY
  let toIndex = wrappers.length
  for (let i = 0; i < wrappers.length; i++) {
    const rect = wrappers[i].getBoundingClientRect()
    const midY = rect.top + rect.height / 2
    if (mouseY < midY) {
      toIndex = i
      break
    }
  }

  dragOverIndex.value = null
  dragSourceIndex.value = null

  if (fromIndex === toIndex || fromIndex === toIndex - 1) return

  store.reorderProcessors(fromIndex, toIndex > fromIndex ? toIndex - 1 : toIndex)
}
</script>

<style scoped>
.processor-panel {
  padding: 16px;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  gap: 0;
  flex-shrink: 0;
}

.panel-heading {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 12px;
  flex-shrink: 0;
}

/* List container */
.proc-list-container {
  flex-shrink: 0;
  max-height: 220px;
  overflow-y: auto;
  overflow-x: hidden;
}

.proc-list {
  position: relative;
}

/* Empty state */
.proc-list__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px 16px;
  color: var(--text-muted);
  font-size: 12px;
  text-align: center;
  border: 1px dashed var(--border-color);
  border-radius: 6px;
  margin-bottom: 8px;
  user-select: none;
}

.proc-list__empty p {
  margin: 1px 0;
  line-height: 1.5;
}

/* Drop indicator */
.proc-list__drop-indicator {
  position: absolute;
  left: 0;
  right: 0;
  z-index: 10;
  pointer-events: none;
  display: flex;
  align-items: center;
  height: 0;
}

.proc-list__drop-line {
  width: 100%;
  height: 2px;
  background-color: var(--accent-color);
  border-radius: 2px;
  box-shadow: 0 0 6px var(--accent-color);
}

.proc-item-wrapper--hidden {
  opacity: 0.3;
}

/* Add section */
.proc-add {
  margin-top: 8px;
  position: relative;
  flex-shrink: 0;
}

.proc-add__btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 500;
  font-family: inherit;
  color: white;
  background-color: var(--accent-color);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.15s;
}

.proc-add__btn:hover {
  background-color: var(--accent-hover);
}

/* Dropdown */
.proc-add__dropdown {
  background-color: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.proc-add__dropdown-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 10px 12px 6px;
}

.proc-add__dropdown-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
  font-family: inherit;
  transition: background-color 0.15s;
  color: var(--text-primary);
}

.proc-add__dropdown-item:hover {
  background-color: var(--bg-secondary);
}

.proc-add__item-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.proc-add__dropdown-item-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.proc-add__dropdown-item-desc {
  font-size: 11px;
  color: var(--text-muted);
  margin-top: 1px;
}

.proc-add__dropdown-cancel {
  width: 100%;
  padding: 8px 12px;
  background: none;
  border: none;
  border-top: 1px solid var(--border-color);
  cursor: pointer;
  font-size: 12px;
  font-family: inherit;
  color: var(--text-muted);
  transition: background-color 0.15s, color 0.15s;
}

.proc-add__dropdown-cancel:hover {
  background-color: var(--bg-secondary);
  color: var(--text-secondary);
}

/* Footer */
.proc-footer {
  flex-shrink: 0;
  margin-top: 6px;
  font-size: 11px;
  color: var(--text-muted);
  text-align: center;
  padding: 2px;
}
</style>
