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
          <span v-if="blessing.pinned" class="badge">置顶</span>
          <span v-else-if="!blessing.isSeed" class="badge">好友</span>
          <span v-else class="badge seed">岁星</span>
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

      <p class="card-body">「{{ blessing.content }}」</p>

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
/* 温润宣纸祝福笺，悬浮于朱漆夜空之上形成画卷级明暗层次 */
.blessing-card {
  position: fixed;
  left: 50%;
  bottom: calc(max(22px, env(safe-area-inset-bottom)) + 76px);
  transform: translateX(-50%);
  z-index: 22;
  width: min(90vw, 412px);
  padding: 18px 20px 16px 22px;
  border-radius: 6px;
  background: var(--paper-surface);
  color: var(--ink-primary);
  border: 1px solid var(--paper-hairline-strong);
  border-left: 3px solid var(--cinnabar);
  box-shadow: 0 24px 56px rgba(8, 6, 6, 0.52);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 9px;
  margin-bottom: 11px;
  border-bottom: 1px dashed rgba(126, 86, 46, 0.28);
}

.card-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.badge {
  font-family: var(--font-serif);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.12em;
  padding: 2px 7px;
  border-radius: 2px;
  background: var(--cinnabar);
  color: #f8eedb;
}

.badge.seed {
  background: rgba(126, 86, 46, 0.15);
  color: var(--ink-secondary);
}

.author {
  font-family: var(--font-serif);
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--ink-primary);
}

.close-btn {
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink-muted);
  width: 26px;
  height: 26px;
  border-radius: 3px;
  cursor: pointer;
  display: grid;
  place-items: center;
}

.close-btn:hover {
  color: var(--cinnabar);
  background: rgba(166, 40, 32, 0.09);
}

.card-body {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 15px;
  line-height: 1.8;
  color: var(--ink-primary);
  letter-spacing: 0.04em;
}

.card-footer {
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid rgba(126, 86, 46, 0.2);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.card-action {
  border: 1px solid rgba(166, 40, 32, 0.36);
  background: transparent;
  color: var(--cinnabar);
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.08em;
  padding: 5px 12px;
  border-radius: 3px;
  cursor: pointer;
  transition: color 0.16s ease, border-color 0.16s ease, background 0.16s ease;
}

.card-action:hover {
  background: var(--cinnabar);
  border-color: var(--cinnabar);
  color: #f8eedb;
}

.card-action.like {
  border-color: rgba(126, 86, 46, 0.35);
  color: var(--ink-secondary);
}

.card-action.like:hover {
  background: rgba(126, 86, 46, 0.14);
  border-color: rgba(126, 86, 46, 0.55);
  color: var(--ink-primary);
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
