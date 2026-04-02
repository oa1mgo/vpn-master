<template>
  <div class="preview-panel">
    <div class="panel-heading">节点预览</div>

    <div v-if="loading" class="preview-status loading">
      <span class="spinner"></span> 正在合并订阅...
    </div>
    <div v-else-if="error" class="preview-status error">
      {{ error }}
    </div>

    <div v-if="!loading && !error">
      <div class="preview-summary">
        共 {{ proxyCount }} 个节点
      </div>
      <div v-if="proxyCount === 0" class="preview-empty">
        暂无节点，请添加订阅源
      </div>
      <ul v-else class="proxy-list">
        <li v-for="(proxy, i) in displayedProxies" :key="i" class="proxy-item">
          <div class="proxy-name">{{ proxy.name || proxy.tag || `Node ${i + 1}` }}</div>
          <div class="proxy-meta">
            <span class="proxy-type">{{ proxy.type || proxy.protocol || 'unknown' }}</span>
            <span v-if="proxy.server" class="proxy-server">{{ proxy.server }}</span>
            <span v-if="proxy.port" class="proxy-port">:{{ proxy.port }}</span>
          </div>
        </li>
        <li v-if="proxies.length > MAX_DISPLAY" class="proxy-more">
          ... 还有 {{ proxies.length - MAX_DISPLAY }} 个节点
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useSubscriptionStore } from '../stores/subscriptions.js'

const store = useSubscriptionStore()

const proxies = ref([])
const loading = ref(false)
const error = ref('')

const MAX_DISPLAY = 200

const proxyCount = computed(() => proxies.value.length)
const displayedProxies = computed(() => proxies.value.slice(0, MAX_DISPLAY))

let debounceTimer = null

async function fetchPreview() {
  // Only trigger if there is something to merge
  const hasContent =
    store.subscriptions.length > 0 || store.processors.length > 0

  if (!hasContent) {
    proxies.value = []
    return
  }

  loading.value = true
  error.value = ''

  try {
    const res = await fetch('/api/merge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscriptions: [...store.subscriptions],
        processors: [...store.processors],
      }),
    })

    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(data.error || `请求失败 (${res.status})`)
    }

    const data = await res.json()
    proxies.value = data.proxies || data.raw || []
  } catch (err) {
    error.value = err.message || '预览请求失败'
    proxies.value = []
  } finally {
    loading.value = false
  }
}

function scheduleFetch() {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(fetchPreview, 500)
}

watch(
  () => [store.subscriptions.length, store.processors.length],
  () => {
    // Watch length changes to detect any mutation
    scheduleFetch()
  },
  { deep: false }
)
</script>

<style scoped>
.preview-panel {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
  border-bottom: 1px solid var(--border-color);
}

.panel-heading {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 16px;
}

.preview-status {
  padding: 10px 12px;
  border-radius: 6px;
  font-size: 13px;
  margin-bottom: 8px;
}

.preview-status.loading {
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 8px;
}

.preview-status.error {
  color: #e5534b;
  background: rgba(229, 83, 75, 0.1);
  border: 1px solid rgba(229, 83, 75, 0.2);
}

.spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid var(--border-color);
  border-top-color: var(--text-secondary);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.preview-summary {
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 12px;
}

.preview-empty {
  color: var(--text-muted);
  font-size: 13px;
  padding: 12px;
  border: 1px dashed var(--border-color);
  border-radius: 6px;
  text-align: center;
}

.proxy-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.proxy-item {
  padding: 6px 10px;
  border-radius: 4px;
  background: var(--bg-secondary, #f9f9f9);
  font-size: 12px;
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.proxy-name {
  font-weight: 500;
  color: var(--text-primary, #333);
  flex-shrink: 0;
  max-width: 50%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.proxy-meta {
  display: flex;
  gap: 4px;
  color: var(--text-muted);
  overflow: hidden;
  flex: 1;
  min-width: 0;
}

.proxy-type {
  background: var(--border-color);
  color: var(--text-secondary);
  padding: 0 4px;
  border-radius: 3px;
  font-size: 11px;
  flex-shrink: 0;
}

.proxy-server,
.proxy-port {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.proxy-more {
  color: var(--text-muted);
  font-size: 12px;
  padding: 4px 10px;
  text-align: center;
}
</style>
