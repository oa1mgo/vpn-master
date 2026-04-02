<template>
  <div class="subscription-list">
    <div class="panel-heading">订阅源</div>

    <div class="sub-list-container">
      <!-- Subscriptions -->
      <div class="sub-list" @dragover.prevent="onDragOver" @drop="onDrop" @dragleave="onDragLeave">
        <div v-if="store.subscriptions.length === 0" class="sub-list__empty">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color: var(--text-muted); margin-bottom: 8px;">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          <p>暂无订阅源</p>
          <p>点击下方按钮添加</p>
        </div>

        <!-- Drop zone indicator -->
        <div v-if="dragOverIndex !== null && dragOverIndex !== dragSourceIndex" class="sub-list__drop-indicator" :style="dropIndicatorStyle">
          <div class="sub-list__drop-line"></div>
        </div>

        <SubscriptionItem
          v-for="(sub, i) in store.subscriptions"
          :key="sub.id || i"
          :subscription="sub"
          :index="i"
          @delete="handleDelete"
          @update="handleUpdate"
        />
      </div>
    </div>

    <!-- Add subscription area -->
    <div class="sub-add">
      <!-- Type selector dropdown -->
      <div v-if="showTypeSelector" class="sub-add__dropdown">
        <div class="sub-add__dropdown-title">选择订阅类型</div>
        <button class="sub-add__dropdown-item" @click="addSubscription('url')">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
          </svg>
          <div>
            <div class="sub-add__dropdown-item-title">URL 订阅</div>
            <div class="sub-add__dropdown-item-desc">从远程地址拉取代理配置</div>
          </div>
        </button>
        <button class="sub-add__dropdown-item" @click="addSubscription('clipboard')">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
          </svg>
          <div>
            <div class="sub-add__dropdown-item-title">剪贴板导入</div>
            <div class="sub-add__dropdown-item-desc">直接粘贴代理配置文本</div>
          </div>
        </button>
        <button class="sub-add__dropdown-cancel" @click="showTypeSelector = false">取消</button>
      </div>

      <!-- Add button -->
      <button v-if="!showTypeSelector" class="sub-add__btn" @click="showTypeSelector = true">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        添加订阅源
      </button>
    </div>

    <!-- Subscription count footer -->
    <div class="sub-footer" v-if="store.subscriptions.length > 0">
      <span>{{ store.subscriptions.length }} 个订阅源</span>
      <span class="sub-footer__sep">|</span>
      <span>{{ enabledCount }} 已启用</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useSubscriptionStore } from '../stores/subscriptions.js'
import SubscriptionItem from './SubscriptionItem.vue'

const store = useSubscriptionStore()

// Type selector visibility
const showTypeSelector = ref(false)

// Drag state
const dragSourceIndex = ref(null)
const dragOverIndex = ref(null)
const dropIndicatorStyle = ref({})

// Computed
const enabledCount = computed(() =>
  store.subscriptions.filter(s => s.enabled !== false).length
)

// Generate a simple unique ID
function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

function addSubscription(type) {
  const newSub = {
    id: genId(),
    name: type === 'url' ? '新建 URL 订阅' : '新建剪贴板订阅',
    type,
    url: type === 'url' ? '' : '',
    localContent: type === 'clipboard' ? '' : '',
    mergeSource: 'remoteFirst',
    enabled: true,
    processors: []
  }
  store.addSubscription(newSub)
  showTypeSelector.value = false
}

function handleDelete(index) {
  store.removeSubscription(index)
}

function handleUpdate(updatedSub) {
  // The subscription object is already mutated reactively inside SubscriptionItem.
  // No additional store action needed for regular updates.
}

// Drag-to-reorder
function onDragOver(e) {
  e.preventDefault()
  e.dataTransfer.dropEffect = 'move'

  const listEl = e.currentTarget
  const children = [...listEl.querySelectorAll('.sub-item')]
  if (children.length === 0) return

  // Find which item the mouse is over
  const mouseY = e.clientY
  let closestIndex = children.length

  for (let i = 0; i < children.length; i++) {
    const rect = children[i].getBoundingClientRect()
    const midY = rect.top + rect.height / 2
    if (mouseY < midY) {
      closestIndex = i
      break
    }
  }

  dragOverIndex.value = closestIndex

  // Calculate drop indicator position
  if (closestIndex < children.length) {
    const rect = children[closestIndex].getBoundingClientRect()
    const containerRect = listEl.getBoundingClientRect()
    dropIndicatorStyle.value = {
      top: (rect.top - containerRect.top) + 'px',
      height: '2px'
    }
  } else {
    const lastChild = children[children.length - 1]
    const rect = lastChild.getBoundingClientRect()
    const containerRect = listEl.getBoundingClientRect()
    dropIndicatorStyle.value = {
      top: (rect.bottom - containerRect.top) + 'px',
      height: '2px'
    }
  }
}

function onDragLeave(e) {
  // Only clear if leaving the list container itself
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
  const children = [...listEl.querySelectorAll('.sub-item')]
  if (children.length === 0) {
    dragOverIndex.value = null
    return
  }

  // Find drop target index
  const mouseY = e.clientY
  let toIndex = children.length

  for (let i = 0; i < children.length; i++) {
    const rect = children[i].getBoundingClientRect()
    const midY = rect.top + rect.height / 2
    if (mouseY < midY) {
      toIndex = i
      break
    }
  }

  dragOverIndex.value = null

  if (fromIndex === toIndex || fromIndex === toIndex - 1) return

  // Perform reorder using array splice (store.subscriptions is reactive)
  const subs = store.subscriptions
  const [moved] = subs.splice(fromIndex, 1)
  const insertAt = toIndex > fromIndex ? toIndex - 1 : toIndex
  subs.splice(insertAt, 0, moved)
}
</script>

<style scoped>
.subscription-list {
  padding: 16px;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 0;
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
.sub-list-container {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  min-height: 0;
}

.sub-list {
  position: relative;
}

/* Empty state */
.sub-list__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 16px;
  color: var(--text-muted);
  font-size: 13px;
  text-align: center;
  border: 1px dashed var(--border-color);
  border-radius: 8px;
  margin-bottom: 8px;
  user-select: none;
}

.sub-list__empty p {
  margin: 2px 0;
  line-height: 1.5;
}

/* Drop indicator */
.sub-list__drop-indicator {
  position: absolute;
  left: 0;
  right: 0;
  z-index: 10;
  pointer-events: none;
  display: flex;
  align-items: center;
}

.sub-list__drop-line {
  width: 100%;
  height: 2px;
  background-color: var(--accent-color);
  border-radius: 2px;
  box-shadow: 0 0 6px var(--accent-color);
}

/* Add section */
.sub-add {
  flex-shrink: 0;
  margin-top: 8px;
  position: relative;
}

.sub-add__btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 9px 16px;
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

.sub-add__btn:hover {
  background-color: var(--accent-hover);
}

/* Dropdown */
.sub-add__dropdown {
  background-color: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.sub-add__dropdown-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 10px 12px 6px;
}

.sub-add__dropdown-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
  font-family: inherit;
  transition: background-color 0.15s;
  color: var(--text-primary);
}

.sub-add__dropdown-item:hover {
  background-color: var(--bg-secondary);
}

.sub-add__dropdown-item svg {
  flex-shrink: 0;
  color: var(--accent-color);
}

.sub-add__dropdown-item-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.sub-add__dropdown-item-desc {
  font-size: 11px;
  color: var(--text-muted);
  margin-top: 1px;
}

.sub-add__dropdown-cancel {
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

.sub-add__dropdown-cancel:hover {
  background-color: var(--bg-secondary);
  color: var(--text-secondary);
}

/* Footer */
.sub-footer {
  flex-shrink: 0;
  margin-top: 8px;
  font-size: 11px;
  color: var(--text-muted);
  text-align: center;
  padding: 4px;
}

.sub-footer__sep {
  margin: 0 6px;
  opacity: 0.5;
}
</style>
