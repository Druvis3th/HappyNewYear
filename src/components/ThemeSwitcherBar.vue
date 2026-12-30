<script setup lang="ts">
import { THEME_LIST, type ThemeSpec } from '../themes/themes';
import type { ThemeId } from '../types/blessing';

defineProps<{
  activeTheme: ThemeId;
}>();

const emit = defineEmits<{
  (e: 'select', id: ThemeId): void;
}>();

function handleSelect(spec: ThemeSpec) {
  emit('select', spec.id);
}
</script>

<template>
  <nav class="theme-switcher" aria-label="视觉风格 Demo 切换">
    <span class="demo-tag">DEMO</span>
    <div class="pill-group" role="tablist" aria-label="风格选项">
      <button
        v-for="spec in THEME_LIST"
        :key="spec.id"
        type="button"
        role="tab"
        :aria-selected="activeTheme === spec.id"
        :title="`${spec.name}：${spec.tagline}`"
        class="theme-btn"
        :class="{ active: activeTheme === spec.id }"
        @click="handleSelect(spec)"
      >
        <span class="dot" :data-swatch="spec.id" aria-hidden="true" />
        <span class="label-full">{{ spec.name }}</span>
        <span class="label-short">{{ spec.shortName }}</span>
      </button>
    </div>
  </nav>
</template>

<style scoped>
.theme-switcher {
  position: fixed;
  top: max(12px, env(safe-area-inset-top));
  left: 50%;
  transform: translateX(-50%);
  z-index: 30;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 8px 5px 12px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
  max-width: calc(100vw - 20px);
}

.demo-tag {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--accent);
  opacity: 0.9;
  padding-right: 4px;
  border-right: 1px solid var(--border);
  user-select: none;
}

.pill-group {
  display: flex;
  align-items: center;
  gap: 4px;
}

.theme-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 12px;
  line-height: 1.2;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
}

.theme-btn:hover {
  color: var(--text-primary);
  background: var(--accent-soft);
}

.theme-btn.active {
  background: var(--accent);
  color: var(--accent-text);
  font-weight: 600;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
  border: 1px solid rgba(255, 255, 255, 0.45);
}

.dot[data-swatch="starry"] {
  background: linear-gradient(135deg, #1b2d5c, #e8c987);
}
.dot[data-swatch="crimson"] {
  background: linear-gradient(135deg, #8c1c26, #e5b769);
}
.dot[data-swatch="cyber"] {
  background: linear-gradient(135deg, #0b242c, #4de8d6);
}
.dot[data-swatch="winter"] {
  background: linear-gradient(135deg, #eef2f6, #5c7a99);
  border-color: rgba(26, 38, 54, 0.35);
}

.label-short {
  display: none;
}

@media (max-width: 580px) {
  .demo-tag {
    display: none;
  }
  .theme-switcher {
    padding: 4px 6px;
  }
  .theme-btn {
    padding: 5px 9px;
    font-size: 12px;
    gap: 5px;
  }
  .label-full {
    display: none;
  }
  .label-short {
    display: inline;
  }
}
</style>
