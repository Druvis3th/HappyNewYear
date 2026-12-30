<script setup lang="ts">
import { computed } from 'vue';
import type { ThemeSpec } from '../themes/themes';

export interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  reached: boolean;
}

const props = defineProps<{
  theme: ThemeSpec;
  toName: string;
  fromName: string;
  countdown: CountdownParts;
  previewMidnight: boolean;
}>();

const emit = defineEmits<{
  (e: 'toggle-midnight'): void;
}>();

const isMidnight = computed(() => props.countdown.reached || props.previewMidnight);
</script>

<template>
  <header class="hero-header">
    <div class="eyebrow-row">
      <span v-if="toName" class="recipient-badge">致 · {{ toName }}</span>
      <span class="eyebrow">{{ theme.yearEyebrow }}</span>
    </div>

    <template v-if="!isMidnight">
      <h1 class="main-title">
        <span class="year-mark">2027</span>
        <span class="title-sep" aria-hidden="true">·</span>
        <span>丁未羊年将至</span>
      </h1>

      <div class="countdown-strip" aria-live="off" aria-label="2027 元旦倒计时">
        <div class="cd-unit">
          <span class="cd-num">{{ countdown.days }}</span>
          <span class="cd-label">天</span>
        </div>
        <span class="cd-colon" aria-hidden="true">:</span>
        <div class="cd-unit">
          <span class="cd-num">{{ countdown.hours }}</span>
          <span class="cd-label">时</span>
        </div>
        <span class="cd-colon" aria-hidden="true">:</span>
        <div class="cd-unit">
          <span class="cd-num">{{ countdown.minutes }}</span>
          <span class="cd-label">分</span>
        </div>
        <span class="cd-colon" aria-hidden="true">:</span>
        <div class="cd-unit">
          <span class="cd-num">{{ countdown.seconds }}</span>
          <span class="cd-label">秒</span>
        </div>
      </div>
    </template>

    <template v-else>
      <h1 class="main-title midnight-title">
        <span class="year-mark">2027</span>
        <span class="title-sep" aria-hidden="true">·</span>
        <span>元旦快乐</span>
      </h1>
      <p class="midnight-subtitle">{{ theme.midnightSubtitle }}</p>
    </template>

    <div class="meta-row">
      <span class="signature">—— {{ fromName }}</span>
      <button
        v-if="!countdown.reached"
        type="button"
        class="midnight-toggle"
        :class="{ active: previewMidnight }"
        @click="emit('toggle-midnight')"
      >
        {{ previewMidnight ? '返回倒计时' : '预览零点效果' }}
      </button>
    </div>
  </header>
</template>

<style scoped>
.hero-header {
  position: fixed;
  top: calc(max(10px, env(safe-area-inset-top)) + 44px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 15;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  pointer-events: none;
  width: min(92vw, 620px);
  padding: 2px 12px;
}

.eyebrow-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
  margin-bottom: 4px;
}

.recipient-badge {
  font-family: var(--font-display);
  font-size: 13px;
  font-weight: 600;
  color: var(--accent);
  background: var(--accent-soft);
  border: 1px solid var(--border-strong);
  padding: 2px 10px;
  border-radius: 999px;
  letter-spacing: 0.06em;
}

.eyebrow {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.2em;
  color: var(--text-muted);
  text-transform: uppercase;
}

.main-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(22px, 3.6vw, 34px);
  font-weight: 500;
  letter-spacing: 0.14em;
  color: var(--text-primary);
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  line-height: 1.25;
}

.year-mark {
  color: var(--accent);
  font-weight: 600;
}

.title-sep {
  opacity: 0.45;
}

.midnight-title {
  text-shadow: 0 0 28px var(--accent-soft);
}

.midnight-subtitle {
  margin: 8px 0 0;
  font-family: var(--font-display);
  font-size: clamp(13px, 1.8vw, 15px);
  letter-spacing: 0.1em;
  color: var(--text-secondary);
}

.countdown-strip {
  margin-top: 6px;
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  padding: 5px 15px;
  border-radius: var(--radius-card);
  background: var(--surface);
  border: 1px solid var(--border);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.cd-unit {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
}

.cd-num {
  font-family: var(--font-num);
  font-variant-numeric: tabular-nums;
  font-size: clamp(17px, 2.4vw, 22px);
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--text-primary);
  min-width: 2ch;
}

.cd-label {
  font-size: 11px;
  color: var(--text-muted);
}

.cd-colon {
  font-family: var(--font-mono);
  font-size: 14px;
  color: var(--accent);
  opacity: 0.55;
  padding: 0 2px;
}

.meta-row {
  margin-top: 6px;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  pointer-events: auto;
}

.signature {
  font-family: var(--font-display);
  font-size: 13px;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
}

.midnight-toggle {
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-secondary);
  font-size: 11px;
  padding: 3px 10px;
  border-radius: 999px;
  cursor: pointer;
  letter-spacing: 0.04em;
  transition: border-color 0.18s ease, color 0.18s ease, background 0.18s ease;
}

.midnight-toggle:hover,
.midnight-toggle.active {
  border-color: var(--border-strong);
  color: var(--accent);
  background: var(--accent-soft);
}

@media (max-width: 580px) {
  .hero-header {
    top: calc(max(10px, env(safe-area-inset-top)) + 44px);
  }
  .countdown-strip {
    padding: 5px 12px;
    gap: 4px;
  }
}
</style>
