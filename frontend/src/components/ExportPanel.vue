<template>
  <div class="export-panel">
    <div class="panel-heading">导出</div>

    <!-- Platform selector -->
    <div class="export-row">
      <label class="export-label" for="platform-select">平台</label>
      <select id="platform-select" v-model="selectedPlatform" class="platform-select">
        <option value="uri">URI (通用)</option>
        <option value="clashmeta">Clash Meta</option>
        <option value="mihomo">mihomo / Clash Meta</option>
        <option value="singbox">Sing-Box</option>
        <option value="json">JSON</option>
      </select>
    </div>

    <!-- Action buttons -->
    <div class="export-actions">
      <button class="btn btn-primary" :disabled="loading" @click="handleDownload">
        <span v-if="loading" class="spinner-sm"></span>
        <span v-else>下载文件</span>
      </button>

      <button class="btn btn-secondary" :disabled="shareLoading" @click="handleShare">
        <span v-if="shareLoading" class="spinner-sm"></span>
        <span v-else>生成分享链接</span>
      </button>
    </div>

    <!-- Error -->
    <div v-if="error" class="export-error">{{ error }}</div>

    <!-- Share link result -->
    <div v-if="shareUrl" class="share-result">
      <div class="share-label">分享链接</div>
      <div class="share-url-row">
        <input
          class="share-url-input"
          type="text"
          :value="shareUrl"
          readonly
          @focus="($event.target as HTMLInputElement).select()"
        />
        <button class="btn-copy" title="复制链接" @click="copyShareUrl">
          {{ copied ? '已复制' : '复制' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useSubscriptionStore } from '../stores/subscriptions.js'

const store = useSubscriptionStore()

const selectedPlatform = ref('uri')
const loading = ref(false)
const shareLoading = ref(false)
const error = ref('')
const shareUrl = ref('')
const copied = ref(false)

async function handleDownload() {
  loading.value = true
  error.value = ''
  shareUrl.value = ''

  try {
    const res = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscriptions: [...store.subscriptions],
        processors: [...store.processors],
        platform: selectedPlatform.value,
      }),
    })

    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(data.error || `导出失败 (${res.status})`)
    }

    // Extract filename from Content-Disposition header
    const disposition = res.headers.get('Content-Disposition') || ''
    const match = disposition.match(/filename="?([^";\n]+)"?/)
    const filename = match ? match[1] : `subscription.${extForPlatform(selectedPlatform.value)}`

    const blob = await res.blob()
    const blobUrl = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = blobUrl
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(blobUrl)
  } catch (err) {
    error.value = err.message || '下载失败'
  } finally {
    loading.value = false
  }
}

async function handleShare() {
  shareLoading.value = true
  error.value = ''
  shareUrl.value = ''

  try {
    const res = await fetch('/api/share', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscriptions: [...store.subscriptions],
        processors: [...store.processors],
        platform: selectedPlatform.value,
      }),
    })

    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(data.error || `分享失败 (${res.status})`)
    }

    const data = await res.json()
    shareUrl.value = data.url || ''
  } catch (err) {
    error.value = err.message || '生成分享链接失败'
  } finally {
    shareLoading.value = false
  }
}

async function copyShareUrl() {
  if (!shareUrl.value) return
  try {
    await navigator.clipboard.writeText(shareUrl.value)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    // Fallback for environments without clipboard API
    const input = document.createElement('input')
    input.value = shareUrl.value
    document.body.appendChild(input)
    input.select()
    document.execCommand('copy')
    document.body.removeChild(input)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  }
}

function extForPlatform(platform) {
  const p = (platform || '').toLowerCase()
  if (['clash', 'clashmeta', 'mihomo', 'clash.meta'].includes(p)) return 'yaml'
  if (['singbox', 'sing-box', 'sing_box', 'json'].includes(p)) return 'json'
  return 'txt'
}
</script>

<style scoped>
.export-panel {
  padding: 16px;
}

.panel-heading {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 16px;
}

.export-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.export-label {
  font-size: 13px;
  color: var(--text-secondary);
  flex-shrink: 0;
  width: 40px;
}

.platform-select {
  flex: 1;
  padding: 6px 10px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--bg-primary, #fff);
  color: var(--text-primary, #333);
  font-size: 13px;
  cursor: pointer;
  outline: none;
}

.platform-select:focus {
  border-color: var(--accent-color, #646cff);
}

.export-actions {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.btn {
  flex: 1;
  padding: 8px 14px;
  border-radius: 6px;
  border: none;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: opacity 0.15s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--accent-color, #646cff);
  color: #fff;
}

.btn-secondary {
  background: var(--bg-secondary, #f0f0f0);
  color: var(--text-primary, #333);
}

.btn-primary:hover:not(:disabled) {
  opacity: 0.85;
}

.btn-secondary:hover:not(:disabled) {
  background: var(--border-color);
}

.spinner-sm {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.export-error {
  font-size: 12px;
  color: #e5534b;
  background: rgba(229, 83, 75, 0.1);
  border: 1px solid rgba(229, 83, 75, 0.2);
  border-radius: 6px;
  padding: 8px 10px;
  margin-bottom: 12px;
}

.share-result {
  margin-top: 8px;
}

.share-label {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.share-url-row {
  display: flex;
  gap: 6px;
}

.share-url-input {
  flex: 1;
  padding: 6px 10px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 12px;
  background: var(--bg-primary, #fff);
  color: var(--text-primary, #333);
  outline: none;
  min-width: 0;
}

.share-url-input:focus {
  border-color: var(--accent-color, #646cff);
}

.btn-copy {
  padding: 6px 12px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--bg-secondary, #f0f0f0);
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s;
}

.btn-copy:hover {
  background: var(--border-color);
}
</style>
