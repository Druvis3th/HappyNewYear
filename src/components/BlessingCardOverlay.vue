<script setup lang="ts">
import type { BlessingItem } from '../types/blessing';

defineProps<{
  blessing: BlessingItem | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'like', id: string): void;
  (e: 'firework'): void;
}>();
</script>

<template>
  <Transition name="card-fade">
    <aside
      v-if="blessing"
      class="blessing-card"
      aria-label="选中的祝福详情"
    >
      <div class="card-header">
        <div class="card-meta">
          <span v-if="blessing.pinned" class="badge">置顶祝福</span>
          <span v-else-if="!blessing.isSeed" class="badge">好友祝福</span>
          <span class="author">{{ blessing.author }}</span>
        </div>
        <button
          type="button"
          class="close-btn"
          aria-label="关闭祝福卡片"
          @click="emit('close')"
        >
          ✕
        </button>
      </div>

      <p class="card-body">“{{ blessing.content }}”</p>

      <div class="card-footer">
        <button type="button" class="card-action" @click="emit('firework')">
          放朵烟花回应
        </button>
        <button type="button" class="card-action like" @click="emit('like', blessing.id)">
          同祝 ({{ blessing.likes }})
        </button>
      </div>
    </aside>
  </Transition>
</template>

<style scoped>
.blessing-card {
  position: fixed;
  left: 50%;
  bottom: calc(max(18px, env(safe-area-inset-bottom)) + 72px);
  transform: translateX(-50%);
  z-index: 22;
  width: min(90vw, 400px);
  padding: 16px 18px;
  border-radius: var(--radius-card);
  background: var(--surface-strong);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-lg);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.card-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.badge {
  font-size: 10px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--accent-text);
}

.author {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.close-btn {
  border: none;
  background: transparent;
  color: var(--text-muted);
  width: 26px;
  height: 26px;
  border-radius: 50%;
  cursor: pointer;
}

.close-btn:hover {
  color: var(--text-primary);
  background: var(--accent-soft);
}

.card-body {
  margin: 0;
  font-family: var(--font-display);
  font-size: 15px;
  line-height: 1.7;
  color: var(--text-primary);
  letter-spacing: 0.03em;
}

.card-footer {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.card-action {
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  padding: 5px 11px;
  border-radius: 999px;
  cursor: pointer;
  transition: color 0.16s ease, border-color 0.16s ease, background 0.16s ease;
}

.card-action:hover {
  color: var(--accent);
  border-color: var(--border-strong);
  background: var(--accent-soft);
}

.card-fade-enter-active,
.card-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.card-fade-enter-from,
.card-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, 10px);
}
</style>
